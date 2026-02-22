const fs = require('fs');
const path = require('path');
const db = require('./database');

async function ensureMigrationsTable() {
  if (db.isPostgres && db.query) {
    await db.query(`CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    return;
  }
  return new Promise((resolve, reject) => {
    db.run(`CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => err ? reject(err) : resolve());
  });
}

async function getApplied() {
  if (db.isPostgres && db.query) {
    const rows = await db.query('SELECT name FROM migrations');
    return rows.rows.map((r) => r.name);
  }
  return new Promise((resolve, reject) => {
    db.all('SELECT name FROM migrations', (err, rows) => {
      if (err) return reject(err);
      resolve(rows.map(r => r.name));
    });
  });
}

async function applyMigration(file) {
  const sql = fs.readFileSync(file, 'utf8');
  if (db.isPostgres && db.query) {
    await db.query(sql);
    const name = path.basename(file);
    await db.query('INSERT INTO migrations (name) VALUES (?)', [name]);
    return;
  }
  return new Promise((resolve, reject) => {
    db.exec(sql, function (err) {
      if (err) return reject(err);
      const name = path.basename(file);
      db.run('INSERT INTO migrations (name) VALUES (?)', [name], (e) => {
        if (e) return reject(e);
        resolve();
      });
    });
  });
}

(async function run() {
  try {
    await ensureMigrationsTable();
    const applied = await getApplied();
    const migrationsDir = db.isPostgres
      ? path.join(__dirname, 'migrations', 'postgres')
      : path.join(__dirname, 'migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found for current database; nothing to do.');
      return process.exit(0);
    }
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    for (const f of files) {
      if (applied.includes(f)) {
        console.log('Skipping applied migration', f);
        continue;
      }
      console.log('Applying', f);
      await applyMigration(path.join(migrationsDir, f));
      console.log('Applied', f);
    }
    console.log('Migrations complete.');
    process.exit(0);
  } catch (e) {
    console.error('Migration error', e);
    process.exit(2);
  }
})();
