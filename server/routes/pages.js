const express = require('express');
const db = require('../db/database');
const router = express.Router();

function ensureAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

// List pages (basic metadata)
router.get('/', ensureAuth, (req, res) => {
  db.all('SELECT id, slug, title, updated_at FROM pages ORDER BY updated_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// Get by id
router.get('/:id', ensureAuth, (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM pages WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });
});

// Get by slug (public)
router.get('/slug/:slug', (req, res) => {
  const slug = req.params.slug;
  db.get('SELECT * FROM pages WHERE slug = ?', [slug], (err, row) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  });
});

// Create
router.post('/', ensureAuth, express.json(), (req, res) => {
  const { slug, title, content } = req.body;
  db.run('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)', [slug, title, content], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ id: this.lastID });
  });
});

// Update
router.put('/:id', ensureAuth, express.json(), (req, res) => {
  const id = req.params.id;
  const { slug, title, content } = req.body;
  db.run('UPDATE pages SET slug = ?, title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [slug, title, content, id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ changed: this.changes });
  });
});

// Delete
router.delete('/:id', ensureAuth, (req, res) => {
  const id = req.params.id;
  db.run('DELETE FROM pages WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;