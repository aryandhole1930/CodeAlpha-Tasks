
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    addComment,
    getPostComments,
    deleteComment
} = require("../controllers/commentController");    

router.post("/", verifyToken, addComment);
router.get("/post/:postId", verifyToken, getPostComments);
router.delete("/:commentId", verifyToken, deleteComment);

module.exports = router;
