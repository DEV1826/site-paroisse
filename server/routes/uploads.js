const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

function ensureAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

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

const sharp = require('sharp');
const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

// resize widths we want to create
const VARIANT_WIDTHS = [480, 768, 1200];

router.post('/', ensureAuth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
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