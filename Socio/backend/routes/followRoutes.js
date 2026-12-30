
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    followUser,
    unfollowUser,
    checkFollowStatus,
    getFollowers,
    getFollowing
} = require("../controllers/followController");
// FOLLOW AND UNFOLLOW
router.post("/", verifyToken, followUser);
router.delete("/", verifyToken, unfollowUser);

// FOLLOWERS AND FOLLOW STATUS
router.get("/followers/:userId", verifyToken, getFollowers);
router.get("/following/:userId", verifyToken, getFollowing);
router.get("/:userId", verifyToken, checkFollowStatus);

module.exports = router;
