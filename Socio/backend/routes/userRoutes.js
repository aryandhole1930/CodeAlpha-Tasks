
const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const verifyToken = require("../middleware/authMiddleware");
const {
    getUserProfile,
    updateUserProfile,
    getProfileStats
} = require("../controllers/userController");

router.get("/profile", verifyToken, getUserProfile);
router.put(
    "/profile",
    verifyToken,
    upload.single("profile_image"),
    updateUserProfile
);
router.get("/profile/stats/:userId", verifyToken, getProfileStats);

module.exports = router;
