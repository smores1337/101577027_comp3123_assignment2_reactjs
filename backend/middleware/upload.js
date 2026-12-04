const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

// Files are kept in memory first so that nothing touches the disk until the
// content has been checked and the rest of the request has been validated.
const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1, fields: 20 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Invalid file type. Only JPEG, PNG and WebP images are allowed.'));
    }
    cb(null, true);
  },
}).single('profile_picture');

// Wraps multer so its errors become clean JSON 400s.
function uploadProfilePicture(req, res, next) {
  multerUpload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, 'File too large. Maximum size is 2 MB.'));
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(new ApiError(400, 'Unexpected file field. Use "profile_picture".'));
    }
    return next(new ApiError(400, 'Invalid file upload.'));
  });
}

module.exports = { uploadProfilePicture, MAX_SIZE, ALLOWED_MIME };
