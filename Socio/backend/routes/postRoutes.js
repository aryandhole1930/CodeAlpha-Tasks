
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    createPost,
    getAllPosts,
    getPostById,
    deletePost,
    getHomeFeed
} = require("../controllers/postController");

router.post(
    "/",
    verifyToken,
    upload.single("post_image"),
    createPost
);
router.get("/", verifyToken, getAllPosts);
router.get("/feed", verifyToken, getHomeFeed);
router.get("/:id", getPostById);
router.delete("/:id", verifyToken, deletePost);


module.exports = router;
