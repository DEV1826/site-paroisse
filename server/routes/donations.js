const express = require('express');
const db = require('../db/database');
const stringify = require('csv-stringify').stringify;
const { body, validationResult } = require('express-validator');
const router = express.Router();

function ensureAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

router.get('/', ensureAuth, (req, res) => {
  db.all('SELECT * FROM donations ORDER BY created_at DESC LIMIT 500', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json(rows);
  });
});

// Public endpoint to submit a donation (from site)
router.post('/',
  // validators
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a number > 0'),
  body('currency').optional().trim().isLength({ max: 8 }),
  body('method').optional().trim().isLength({ max: 32 }),
  body('message').optional().trim().isLength({ max: 1000 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, amount, currency = 'XAF', method = 'unknown', message = '' } = req.body;
    try {
      db.run('INSERT INTO donations (name, email, amount, currency, method, message) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, amount, currency, method, message], function (err) {
          if (err) {
            console.error('DB insert donation error', err);
            return res.status(500).json({ error: 'DB error' });
          }
          res.json({ id: this.lastID });
        });
    } catch (e) {
      console.error('Donation handling error', e);
      res.status(500).json({ error: 'Processing failed' });
    }
  }
);

router.get('/export', ensureAuth, (req, res) => {
  db.all('SELECT * FROM donations ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="donations.csv"');
    stringify(rows, { header: true }).pipe(res);
  });
});

module.exports = router;