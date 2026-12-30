
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    likePost,
    unlikePost,
    checkLikeStatus
} = require("../controllers/likeController");

router.post("/", verifyToken, likePost);
router.delete("/", verifyToken, unlikePost);
router.get("/:postId", verifyToken, checkLikeStatus);

module.exports = router;

