const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const ApiError = require('./ApiError');
const logger = require('./logger');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const PUBLIC_PREFIX = '/uploads/';

// Detect the real image type from the file's first bytes (never trust the
// client-supplied name or MIME type).
function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

// Checks the content, then writes it under a random server-generated name.
async function saveImage(file) {
  const ext = detectImageType(file.buffer);
  if (!ext) {
    throw new ApiError(400, 'Invalid file type. Only JPEG, PNG and WebP images are allowed.');
  }
  const name = `${Date.now()}-${crypto.randomBytes(16).toString('hex')}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer, { flag: 'wx' });
  return PUBLIC_PREFIX + name;
}

// Removes a stored image. Only plain file names inside UPLOAD_DIR are accepted,
// so a stored value can never be used for path traversal.
async function deleteImage(publicPath) {
  if (!publicPath || !publicPath.startsWith(PUBLIC_PREFIX)) return;
  const name = path.basename(publicPath);
  if (!/^[\w-]+\.(jpg|png|webp)$/.test(name)) return;
  try {
    await fs.unlink(path.join(UPLOAD_DIR, name));
  } catch (err) {
    if (err.code !== 'ENOENT') logger.warn('Could not delete image', { file: name, error: err.message });
  }
}

module.exports = { saveImage, deleteImage, UPLOAD_DIR };
