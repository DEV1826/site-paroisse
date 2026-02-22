const bcrypt = require('bcrypt');
const db = require('./database');

async function run() {
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD;

  if (db.isPostgres) {
    try {
      await db.query(`CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE,
        password_hash TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`);

      await db.query(`CREATE TABLE IF NOT EXISTS donations (
        id SERIAL PRIMARY KEY,
        name TEXT,
        email TEXT,
        amount DOUBLE PRECISION,
        currency TEXT,
        method TEXT,
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`);

      await db.query(`CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        name TEXT,
        email TEXT,
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`);

      await db.query(`CREATE TABLE IF NOT EXISTS pages (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE,
        title TEXT,
        content TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`);

      await db.query(`CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title TEXT,
        description TEXT,
        start_date TEXT,
        end_date TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`);

      if (adminPass) {
        const hash = await bcrypt.hash(adminPass, 10);
        await db.query(`
          INSERT INTO users (username, password_hash)
          VALUES (?, ?)
          ON CONFLICT (username) DO NOTHING
        `, [adminUser, hash]);

        const row = await db.query('SELECT id FROM users WHERE username = ?', [adminUser]);
        if (row.rows.length) {
          console.log(`Admin ready: ${adminUser}`);
        }
      } else {
        console.log('No ADMIN_PASSWORD provided; skipping default admin creation. Set ADMIN_PASSWORD to create an initial admin.');
      }

      console.log('PostgreSQL initialization complete.');
    } catch (e) {
      console.error('PostgreSQL init error', e);
      process.exit(2);
    } finally {
      if (db.close) await db.close();
    }
    return;
  }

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

    console.log('SQLite initialization complete.');
  });
}

run();
