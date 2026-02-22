const path = require('path');

const isPostgres = Boolean(process.env.DATABASE_URL);

function toPgSql(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

if (isPostgres) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false }
  });

  function callbackWithContext(cb, context, err, result) {
    if (typeof cb === 'function') cb.call(context, err, result);
  }

  const db = {
    isPostgres: true,
    query: (sql, params = []) => pool.query(toPgSql(sql), params),
    serialize: (fn) => fn(),
    exec: (sql, cb) => {
      pool.query(sql).then(() => callbackWithContext(cb, {}, null)).catch((err) => callbackWithContext(cb, {}, err));
    },
    get: (sql, params = [], cb) => {
      pool.query(toPgSql(sql), params)
        .then((r) => callbackWithContext(cb, {}, null, r.rows[0] || undefined))
        .catch((err) => callbackWithContext(cb, {}, err));
    },
    all: (sql, params = [], cb) => {
      pool.query(toPgSql(sql), params)
        .then((r) => callbackWithContext(cb, {}, null, r.rows))
        .catch((err) => callbackWithContext(cb, {}, err));
    },
    run: (sql, params = [], cb) => {
      const trimmed = sql.trim();
      const isInsert = /^insert\s+/i.test(trimmed);
      let finalSql = toPgSql(sql);
      if (isInsert && !/\breturning\b/i.test(finalSql)) {
        finalSql += ' RETURNING id';
      }
      pool.query(finalSql, params)
        .then((r) => {
          const ctx = {
            lastID: isInsert && r.rows[0] ? r.rows[0].id : undefined,
            changes: r.rowCount || 0
          };
          callbackWithContext(cb, ctx, null);
        })
        .catch((err) => callbackWithContext(cb, { lastID: undefined, changes: 0 }, err));
    },
    close: () => pool.end()
  };

  module.exports = db;
} else {
  const sqlite3 = require('sqlite3').verbose();
  const dbPath = process.env.DATABASE_PATH
    ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
    : path.join(__dirname, '..', 'database.sqlite');

  const sqlite = new sqlite3.Database(dbPath, (err) => {
    if (err) return console.error('Failed to open DB', err);
  });

  sqlite.isPostgres = false;
  sqlite.query = null;

  module.exports = sqlite;
}
