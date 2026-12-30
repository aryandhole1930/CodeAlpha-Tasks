
const router = require('express').Router();

const verifyToken = require('../middleware/authMiddleware');
const uploadVideo = require('../middleware/videoUploadMiddleware');

const {
    getReels,
    getUserReels,
    createReel,
    toggleReelLike,
    getReelComments,
    addReelComment,
    deleteReel
} = require('../controllers/reelController');

router.use(verifyToken);

router.get('/', getReels);
router.get('/user/:userId', getUserReels);

router.post('/', uploadVideo.single('reel_video'), createReel);

router.get('/:reelId/comments', getReelComments);
router.post('/:reelId/comments', addReelComment);

router.post('/:reelId/like', toggleReelLike);
router.delete('/:reelId', deleteReel);

module.exports = router;
