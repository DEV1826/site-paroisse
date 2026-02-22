const express = require('express');
const db = require('../db/database');
const router = express.Router();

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
