const router = require('express').Router();
const verifyToken = require('../middleware/authMiddleware');
const { searchUsers, getSuggestions, getPublicProfile } = require('../controllers/discoveryController');
router.use(verifyToken);
router.get('/search', searchUsers);
router.get('/suggestions', getSuggestions);
router.get('/:userId', getPublicProfile);
module.exports = router;
