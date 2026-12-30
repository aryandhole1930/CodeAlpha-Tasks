const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, uniqueName + path.extname(file.originalname).toLowerCase());
    }
});

const allowedTypes = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const fileFilter = (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.has(extension) && allowedMimes.has(file.mimetype.toLowerCase())) cb(null, true);
    else cb(new Error('Only JPG, JPEG, PNG and WEBP images are allowed.'));
};

module.exports = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
