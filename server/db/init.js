const bcrypt = require('bcrypt');
const db = require('./database');

async function run() {
  db.serialize(async () => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password_hash TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      amount REAL,
      currency TEXT,
      method TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE,
      title TEXT,
      content TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      description TEXT,
      start_date TEXT,
      end_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Create admin user only if ADMIN_PASSWORD env var is provided (avoid shipping default credentials)
    const adminUser = process.env.ADMIN_USER || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD;
    if (adminPass) {
      db.get('SELECT id FROM users WHERE username = ?', [adminUser], async (err, row) => {
        if (err) return console.error('DB error checking admin user', err);
        if (!row) {
          try {
            const hash = await bcrypt.hash(adminPass, 10);
            db.run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [adminUser, hash], (e) => {
              if (e) console.error('Failed to create admin', e);
              else console.log(`Created admin user: ${adminUser} (from ADMIN_PASSWORD)`);
            });
          } catch (e) {
            console.error('Error hashing admin password', e);
          }
        } else {
          console.log('Admin user already exists.');
        }
      });
    } else {
      console.log('No ADMIN_PASSWORD provided; skipping default admin creation. Set ADMIN_PASSWORD to create an initial admin.');
    }

    console.log('DB initialization complete.');
  });
}

run();