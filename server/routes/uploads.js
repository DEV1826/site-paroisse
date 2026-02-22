const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const sharp = require('sharp');

function ensureAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

const useCloudinary = Boolean(process.env.CLOUDINARY_URL);
const cloudinaryFolder = process.env.CLOUDINARY_FOLDER || 'paroisse/uploads';

const uploadsDir = path.join(__dirname, '..', '..', 'assets', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-z0-9A-Z.-]/g, '_');
    cb(null, safe);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Invalid file type'), false);
};

const upload = multer({
  storage: useCloudinary ? multer.memoryStorage() : storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

let cloudinary = null;
if (useCloudinary) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    secure: true
  });
}

// resize widths we want to create
const VARIANT_WIDTHS = [480, 768, 1200];

function getCloudinaryVariants(publicId) {
  return VARIANT_WIDTHS.map((w) => ({
    w,
    url: cloudinary.url(publicId, {
      width: w,
      crop: 'limit',
      fetch_format: 'auto',
      quality: 'auto',
      secure: true
    })
  }));
}

router.post('/', ensureAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  if (useCloudinary) {
    try {
      const ext = path.extname(req.file.originalname).replace('.', '') || 'jpg';
      const baseName = path.basename(req.file.originalname, path.extname(req.file.originalname)).replace(/[^a-z0-9A-Z.-]/g, '_');

      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
          folder: cloudinaryFolder,
          resource_type: 'image',
          format: ext,
          public_id: `${Date.now()}-${baseName}`,
          overwrite: false
        }, (err, result) => {
          if (err) return reject(err);
          resolve(result);
        });
        stream.end(req.file.buffer);
      });

      const variants = getCloudinaryVariants(uploaded.public_id);
      return res.json({
        url: uploaded.secure_url,
        filename: path.basename(uploaded.public_id),
        variants
      });
    } catch (e) {
      console.error('Cloudinary upload processing error', e);
      return res.status(500).json({ error: 'Processing failed' });
    }
  }

  try {
    const filePath = path.join(uploadsDir, req.file.filename);
    const ext = path.extname(req.file.filename).toLowerCase();
    const base = req.file.filename.slice(0, -ext.length);

    const variants = [];
    // create variants in parallel
    await Promise.all(VARIANT_WIDTHS.map(async (w) => {
      const outName = `${base}-${w}${ext}`;
      const outPath = path.join(uploadsDir, outName);
      try {
        await sharp(filePath)
          .resize({ width: w, withoutEnlargement: true })
          .toFile(outPath);
        variants.push({ w, url: '/assets/uploads/' + outName });
      } catch (e) {
        // ignore individual resize errors
        console.error('Resize failed for', outName, e);
      }
    }));

    const url = '/assets/uploads/' + req.file.filename;
    res.json({ url, filename: req.file.filename, variants });
  } catch (e) {
    console.error('Upload processing error', e);
    res.status(500).json({ error: 'Processing failed' });
  }
});

// List uploaded files (protected)
router.get('/list', ensureAuth, (req, res) => {
  if (useCloudinary) {
    cloudinary.api.resources({
      type: 'upload',
      resource_type: 'image',
      prefix: cloudinaryFolder + '/',
      max_results: 200
    }).then((result) => {
      const out = (result.resources || []).map((r) => ({
        filename: path.basename(r.public_id),
        url: r.secure_url,
        size: r.bytes || 0,
        mtime: r.created_at,
        variants: getCloudinaryVariants(r.public_id)
      }));
      res.json(out.sort((a, b) => new Date(b.mtime) - new Date(a.mtime)));
    }).catch((err) => {
      console.error('Cloudinary list error', err);
      res.status(500).json({ error: 'Failed to read uploads' });
    });
    return;
  }

  const dir = uploadsDir;
  fs.readdir(dir, (err, files) => {
    if (err) return res.status(500).json({ error: 'Failed to read uploads' });

    // group files by base name (original without -{width} suffix)
    const groups = {};
    files.filter(f => !f.startsWith('.')).forEach(f => {
      const stat = fs.statSync(path.join(dir, f));
      // match variants like name-480.jpg
      const m = f.match(/(.+)-(\d+)\.(jpg|jpeg|png|gif|webp)$/i);
      if (m) {
        const base = m[1] + path.extname(f);
        groups[base] = groups[base] || { filename: base, url: '/assets/uploads/' + base, size: 0, mtime: new Date(0), variants: [] };
        groups[base].variants.push({ w: parseInt(m[2],10), url: '/assets/uploads/' + f });
        const st = stat;
        if (st.mtime > groups[base].mtime) groups[base].mtime = st.mtime;
      } else {
        groups[f] = groups[f] || { filename: f, url: '/assets/uploads/' + f, size: stat.size, mtime: stat.mtime, variants: [] };
      }
    });

    const out = Object.values(groups).map(g => ({ ...g, variants: (g.variants||[]).sort((a,b)=> a.w - b.w) }));
    res.json(out.sort((a,b)=> new Date(b.mtime) - new Date(a.mtime)));
  });
});

module.exports = router;
