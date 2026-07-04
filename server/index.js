const path = require('path');
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const bodyParser = require('express').json;
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { doubleCsrf } = require('csrf-csrf');
const { createLogger, format, transports } = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const authRoutes = require('./routes/auth');
const donationsRoutes = require('./routes/donations');
const pagesRoutes = require('./routes/pages');
const uploadsRoutes = require('./routes/uploads');

const app = express();
const PORT = process.env.PORT || 3000;
const siteRoot = path.join(__dirname, '..');

// Winston logger
const logsDir = path.join(__dirname, '..', 'logs');
try { require('fs').mkdirSync(logsDir, { recursive: true }); } catch (e) {}
const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: format.combine(format.timestamp(), format.json()),
  transports: [
    new transports.Console(),
    new DailyRotateFile({
      filename: path.join(logsDir, 'server-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      zippedArchive: true,
    })
  ]
});

// Basic middleware
const corsOrigin = process.env.CORS_ORIGIN || false;
app.use(cors({ origin: corsOrigin }));
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com", "https://cdn.tiny.cloud"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'", "https://cdn.jsdelivr.net", "https://cdn.tiny.cloud"],
      frameSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(bodyParser());
app.use(express.urlencoded({ extended: true }));

// Logging via morgan -> winston
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
}

// Rate limiter for API endpoints
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api/', apiLimiter);

// CSRF protection via double-submit cookie (csrf-csrf)
const { generateCsrfToken, doubleCsrfProtection, invalidCsrfTokenError } = doubleCsrf({
  getSecret: (req) => process.env.SESSION_SECRET || 'dev-only-change-me',
  getSessionIdentifier: (req) => req.session.id,
  cookieName: 'x-csrf-token',
  cookieOptions: {
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true
  },
  getTokenFromRequest: (req) => req.headers['x-csrf-token']
});

// Optionally use Redis for sessions when REDIS_URL is provided
const SESSION_SECRET_DEFAULT = 'dev-only-change-me';
const sessionSecret = process.env.SESSION_SECRET || SESSION_SECRET_DEFAULT;
if (sessionSecret === SESSION_SECRET_DEFAULT) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set to a strong random value in production');
  }
  logger.warn('SESSION_SECRET is using the insecure default — set it in .env before any real deployment');
}
let sessionOptions = {
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: (process.env.NODE_ENV === 'production'),
    httpOnly: true,
    sameSite: 'lax'
  }
};
if (process.env.REDIS_URL) {
  try {
    const RedisStore = require('connect-redis')(session);
    const { createClient } = require('redis');
    const client = createClient({ url: process.env.REDIS_URL });
    client.connect().catch((e) => logger.warn('Redis connect error', e));
    sessionOptions.store = new RedisStore({ client });
  } catch (e) {
    logger.warn('Redis session store not configured', e);
  }
}
app.use(session(sessionOptions));
app.use(cookieParser()); // must be after express-session (csrf-csrf requirement)

// Protect admin static: require session for admin pages (allow login and auth paths)
app.use('/admin', (req, res, next) => {
  const allow = ['/login.html', '/login', '/api/auth', '/api/auth/login', '/api/auth/logout'];
  if (req.session && req.session.user) return next();
  if (allow.some(a => req.path.startsWith(a))) return next();
  // serve login page for unauthenticated requests
  return res.sendFile(path.join(__dirname, 'public', 'admin', 'login.html'));
});
app.use('/admin', express.static(path.join(__dirname, 'public', 'admin')));

// Serve only public web assets and explicit public pages (avoid exposing /server and logs)
app.use('/assets', express.static(path.join(siteRoot, 'assets')));
app.get('/', (req, res) => {
  res.sendFile(path.join(siteRoot, 'koutaba-index.html'));
});

const publicPages = new Set([
  'koutaba-index.html',
  'koutaba-about.html',
  'koutaba-activities.html',
  'koutaba-events.html',
  'contact.html',
  'don.html'
]);

app.get('/:page', (req, res, next) => {
  const page = req.params.page;
  if (!publicPages.has(page)) return next();
  return res.sendFile(path.join(siteRoot, page));
});

app.use((req, res, next) => {
  if (req.path.startsWith('/server') || req.path.startsWith('/logs') || req.path.startsWith('/node_modules')) {
    return res.status(404).sendFile(path.join(siteRoot, '404.html'));
  }
  return next();
});

// CSRF token endpoint — touch session to get a stable ID before generating the token
// (saveUninitialized:false would otherwise give a different session ID every request)
app.get('/api/csrf-token', (req, res) => {
  if (!req.session.csrfInit) req.session.csrfInit = true;
  req.session.save(() => {
    res.json({ csrfToken: generateCsrfToken(req, res) });
  });
});

// API routes — protected by double-submit CSRF
app.use('/api/auth', doubleCsrfProtection, authRoutes);
app.use('/api/donations', doubleCsrfProtection, donationsRoutes);
app.use('/api/pages', doubleCsrfProtection, pagesRoutes);
app.use('/api/uploads', doubleCsrfProtection, uploadsRoutes);
// Public contact form endpoint
app.use('/api/contacts', doubleCsrfProtection, require('./routes/contacts'));

// Simple protected admin page redirect
app.get('/admin/', (req, res) => {
  if (!req.session || !req.session.user) return res.sendFile(path.join(__dirname, 'public', 'admin', 'login.html'));
  res.sendFile(path.join(__dirname, 'public', 'admin', 'dashboard.html'));
});

// Custom 404 — must be after all routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(siteRoot, '404.html'));
});

// Start server bound to 0.0.0.0 so it's reachable on all interfaces and log the PID
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://localhost:${PORT} (pid ${process.pid})`);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception: ' + (err && err.stack ? err.stack : err));
});
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection: ' + reason);
});

// Centralized error handler (JSON API-friendly)
app.use((err, req, res, next) => {
  if (err === invalidCsrfTokenError || (err && err.code === 'EBADCSRFTOKEN')) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  logger.error('Unhandled error: ' + (err && err.stack ? err.stack : err));
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: 'Internal server error' });
});
