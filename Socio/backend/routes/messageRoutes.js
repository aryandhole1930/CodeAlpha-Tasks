const router = require('express').Router();
const verifyToken = require('../middleware/authMiddleware');
const { getConversations, getMessages, sendMessage } = require('../controllers/messageController');
router.use(verifyToken);
router.get('/', getConversations);
router.get('/:userId', getMessages);
router.post('/', sendMessage);
module.exports = router;
