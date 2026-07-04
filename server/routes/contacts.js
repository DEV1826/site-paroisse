const express = require('express');
const db = require('../db/database');
const router = express.Router();

function ensureAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

// Admin: list contact submissions
router.get('/', ensureAuth, (req, res) => {
  db.all('SELECT * FROM contacts ORDER BY created_at DESC LIMIT 500', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// Admin: delete a contact
router.delete('/:id', ensureAuth, (req, res) => {
  db.run('DELETE FROM contacts WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ deleted: this.changes });
  });
});

// Public endpoint to receive contact form submissions
router.post('/', express.urlencoded({ extended: true }), (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run('INSERT INTO contacts (name, email, message) VALUES (?, ?, ?)', [name, email, message], function (err) {
    if (err) {
      console.error('DB error inserting contact:', err);
      return res.status(500).json({ error: 'DB error' });
    }
    res.json({ id: this.lastID });
  });
});

module.exports = router;
