const router = require('express').Router();
const verifyToken = require('../middleware/authMiddleware');
const { savePost, unsavePost, getSavedPosts } = require('../controllers/savedController');
router.use(verifyToken);
router.get('/', getSavedPosts);
router.post('/', savePost);
router.delete('/', unsavePost);
module.exports = router;
