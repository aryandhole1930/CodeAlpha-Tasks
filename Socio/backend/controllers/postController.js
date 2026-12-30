
const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
// CREATE A NEW POST
const createPost = async (req, res) => {
    try {
        const userId = req.user.id;
        const { caption } = req.body;

        const cleanCaption = caption ? caption.trim() : null;

        if (!cleanCaption && !req.file) {
            return res.status(400).json({
                message: "A post must contain a caption or an image."
            });
        }

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        const result = await pool.query(
            `INSERT INTO posts (user_id, caption, image_url)
             VALUES ($1, $2, $3)
             RETURNING id, user_id, caption, image_url, created_at`,
            [userId, cleanCaption, imageUrl]
        );

        return res.status(201).json({
            message: "Post created successfully!",
            post: result.rows[0]
        });

    } catch (error) {
        console.error("Create Post Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// GET ALL POSTS (SOCIAL MEDIA FEED)
const getAllPosts = async (req, res) => {
    try {
        const viewerId = req.user.id;
        const result = await pool.query(
            `SELECT
                posts.id, posts.caption, posts.image_url, posts.created_at,
                users.id AS user_id, users.username, users.full_name, users.profile_image,
                (SELECT COUNT(*) FROM likes WHERE likes.post_id = posts.id) AS likes_count,
                (SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id) AS comments_count,
                EXISTS (SELECT 1 FROM likes WHERE likes.post_id = posts.id AND likes.user_id = $1) AS liked_by_user,
                EXISTS (SELECT 1 FROM followers WHERE followers.follower_id = $1 AND followers.following_id = posts.user_id) AS is_following,
                EXISTS (SELECT 1 FROM saved_posts WHERE saved_posts.post_id = posts.id AND saved_posts.user_id = $1) AS is_saved
             FROM posts
             INNER JOIN users ON posts.user_id = users.id
             ORDER BY posts.created_at DESC
             LIMIT 100`, [viewerId]
        );
        return res.status(200).json({ message: 'Discover feed retrieved successfully.', totalPosts: result.rows.length, posts: result.rows });
    } catch (error) {
        console.error('Get Posts Error:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

// GET SINGLE POST BY ID
const getPostById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                message: "Invalid post ID."
            });
        }

        const result = await pool.query(
            `SELECT
                posts.id,
                posts.caption,
                posts.image_url,
                posts.created_at,
                users.id AS user_id,
                users.username,
                users.full_name,
                users.profile_image,
                (SELECT COUNT(*) FROM likes
                 WHERE likes.post_id = posts.id) AS likes_count,
                (SELECT COUNT(*) FROM comments
                 WHERE comments.post_id = posts.id) AS comments_count
             FROM posts
             INNER JOIN users
             ON posts.user_id = users.id
             WHERE posts.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found."
            });
        }

        return res.status(200).json({
            message: "Post retrieved successfully!",
            post: result.rows[0]
        });

    } catch (error) {
        console.error("Get Post Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// DELETE OWN POST
const deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                message: "Invalid post ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM posts
             WHERE id = $1 AND user_id = $2
             RETURNING id, image_url`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found or you are not authorized to delete it."
            });
        }

        const imageUrl = result.rows[0].image_url;

        if (imageUrl && imageUrl.startsWith('/uploads/')) {
            const imagePath = path.join(__dirname, '..', imageUrl.replace(/^\//, ''));
            fs.unlink(imagePath, (error) => {
                if (error && error.code !== 'ENOENT') console.error('Image deletion error:', error);
            });
        }

        return res.status(200).json({
            message: "Post deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Post Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// GET HOME FEED
const getHomeFeed = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT
                posts.id,
                posts.caption,
                posts.image_url,
                posts.created_at,
                users.id AS user_id,
                users.username,
                users.full_name,
                users.profile_image,

                (SELECT COUNT(*)
                 FROM likes
                 WHERE likes.post_id = posts.id) AS likes_count,

                (SELECT COUNT(*)
                 FROM comments
                 WHERE comments.post_id = posts.id) AS comments_count,

                EXISTS (
                    SELECT 1
                    FROM likes
                    WHERE likes.post_id = posts.id
                    AND likes.user_id = $1
                ) AS liked_by_user,

                EXISTS (SELECT 1 FROM saved_posts WHERE saved_posts.post_id = posts.id AND saved_posts.user_id = $1) AS is_saved

             FROM posts

             INNER JOIN users
             ON posts.user_id = users.id

             WHERE posts.user_id = $1

             OR EXISTS (
                 SELECT 1
                 FROM followers
                 WHERE followers.follower_id = $1
                 AND followers.following_id = posts.user_id
             )

             ORDER BY posts.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            message: "Home feed retrieved successfully!",
            totalPosts: result.rows.length,
            posts: result.rows
        });

    } catch (error) {
        console.error("Get Home Feed Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    createPost,
    getAllPosts,
    getPostById,
    deletePost,
    getHomeFeed
};
