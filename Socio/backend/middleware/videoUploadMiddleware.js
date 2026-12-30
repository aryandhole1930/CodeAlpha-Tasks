const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads', 'reels');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const safeExt = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
    }
});

const allowed = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
module.exports = multer({
    storage,
    fileFilter: (_req, file, cb) => allowed.has(file.mimetype)
        ? cb(null, true)
        : cb(new Error('Use an MP4, WebM or MOV video.')),
    limits: { fileSize: 50 * 1024 * 1024 }
});
