const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const appLog = fs.createWriteStream(path.join(LOG_DIR, 'app.log'), { flags: 'a' });

// Keys that must never reach the log files.
const SENSITIVE = /pass(word)?|token|secret|authorization/i;

function scrub(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const out = {};
  for (const [k, v] of Object.entries(meta)) {
    out[k] = SENSITIVE.test(k) ? '[REDACTED]' : v;
  }
  return out;
}

function write(level, message, meta) {
  const entry = { timestamp: new Date().toISOString(), level, message };
  if (meta) entry.meta = scrub(meta);
  const line = JSON.stringify(entry);
  appLog.write(line + '\n');
  if (process.env.NODE_ENV !== 'test') {
    (level === 'error' ? console.error : console.log)(line);
  }
}

module.exports = {
  info: (msg, meta) => write('info', msg, meta),
  warn: (msg, meta) => write('warn', msg, meta),
  error: (msg, meta) => write('error', msg, meta),
  LOG_DIR,
};
