Koutaba server (admin)

Quick start
1. cd server
2. npm install
3. cp .env.example .env && edit .env with your secrets
4. npm run initdb    # creates database.sqlite; set ADMIN_PASSWORD in .env
5. npm run migrate   # apply database migrations
6. npm run dev       # or npm start for production

Endpoints
- GET /admin/login.html  : admin login page
- GET /admin/            : admin dashboard (requires login)
- POST /api/auth/login   : { username, password }
- POST /api/auth/logout  : logout
- GET  /api/donations    : list donations (requires auth)
- GET  /api/donations/export : CSV export (requires auth)

Environment variables (.env)
- `PORT` — HTTP port (default 3000)
- `NODE_ENV` — "development" | "production"
- `SESSION_SECRET` — strong secret for sessions (required in production)
- `ADMIN_PASSWORD` — password for initial admin user
- `REDIS_URL` — optional Redis URL for persistent sessions (ex. redis://localhost:6379)
- `CORS_ORIGIN` — optional CORS origin (default: allow all)
- `LOG_LEVEL` — logging level (debug|info|warn|error, default: info)

Backups
- Windows: run `backup.bat [backup_dir]` to copy database.sqlite
- Linux/Mac: run `./backup.sh [backup_dir]` to copy database.sqlite
- Logs: daily rotating logs in `logs/server-YYYY-MM-DD.log` (14 days retention)

Migrations
- Run `npm run migrate` to apply pending database migrations
- Migrations are tracked in the `migrations` table
- Add new migrations as `.sql` files in `db/migrations/` (name them `NNN_description.sql`)

Notes
- Do NOT keep default credentials. Set `ADMIN_PASSWORD` then run `npm run initdb` to create the initial admin.
- In production, set `SESSION_SECRET` and `NODE_ENV=production`. Use HTTPS behind a reverse proxy.
- The server supports optional Redis sessions when `REDIS_URL` is set.
- This project uses `sharp` for image resizing; on some systems `sharp` needs build tools or libvips; see https://sharp.pixelplumbing.com/install if `npm install` fails.

Next recommended steps for production
- Configure secure secrets in `.env` (SESSION_SECRET, REDIS_URL)
- Set up automated backups (cronjob or Docker volume backup)
- Add monitoring (Sentry / Prometheus) and CI (GitHub Actions)
- Deploy via Docker (see docker-compose.yml)
- Configure HTTPS / reverse proxy (nginx)
