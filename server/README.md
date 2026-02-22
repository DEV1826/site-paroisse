Koutaba server (admin)

Quick start
1. cd server
2. npm install
3. copy `.env.example` to `.env` and edit secrets
4. npm run initdb
5. npm run migrate
6. npm run dev (or npm start)

Endpoints
- GET /admin/login.html : admin login page
- GET /admin/ : admin dashboard (requires login)
- POST /api/auth/login : { username, password }
- POST /api/auth/logout : logout
- GET /api/donations : list donations (requires auth)
- GET /api/donations/export : CSV export (requires auth)

Environment variables
- PORT : HTTP port (default 3000)
- NODE_ENV : development | production
- SESSION_SECRET : required in production
- ADMIN_USER : initial admin username (default admin)
- ADMIN_PASSWORD : initial admin password
- DATABASE_URL : PostgreSQL URL (recommended in production)
- PGSSLMODE : set `require` in cloud environments
- REDIS_URL : optional Redis URL for persistent sessions
- CLOUDINARY_URL : optional Cloudinary URL for persistent uploads
- CLOUDINARY_FOLDER : optional folder for Cloudinary uploads (default `paroisse/uploads`)
- CORS_ORIGIN : allowed origin (set explicitly in production)
- LOG_LEVEL : debug | info | warn | error
- DATABASE_PATH : sqlite path (used only when DATABASE_URL is not set)

Database modes
- If `DATABASE_URL` is set: PostgreSQL is used.
- Otherwise: local SQLite file is used (`server/database.sqlite`).

Uploads modes
- If `CLOUDINARY_URL` is set: uploads are stored on Cloudinary (recommended in production).
- Otherwise: uploads are stored locally in `assets/uploads` (not durable on ephemeral filesystems).

Backups
- Windows: `backup.bat [backup_dir]`
- Linux/Mac: `./backup.sh [backup_dir]`

Notes
- Do not keep default credentials.
- In production, use HTTPS behind a reverse proxy.
