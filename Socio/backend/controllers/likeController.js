
const pool = require("../config/db");

// LIKE A POST

// LIKE A POST
const likePost = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        const userId = req.user.id;
        const { post_id } = req.body;

        if (!post_id || !/^\d+$/.test(String(post_id))) {
            return res.status(400).json({
                message: "A valid post ID is required."
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        // Check whether post exists and retrieve owner
        const post = await client.query(
            "SELECT id, user_id FROM posts WHERE id = $1",
            [post_id]
        );

        if (post.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                message: "Post not found."
            });
        }

        const postOwnerId = post.rows[0].user_id;

        // Insert like without allowing duplicates
        const result = await client.query(
            `INSERT INTO likes (post_id, user_id)
             VALUES ($1, $2)
             ON CONFLICT (post_id, user_id) DO NOTHING
             RETURNING id`,
            [post_id, userId]
        );

        // Create notification only for a new like
        // and only when liking someone else's post
        if (
            result.rows.length > 0 &&
            String(postOwnerId) !== String(userId)
        ) {
            await client.query(
                `INSERT INTO notifications (
                    recipient_id,
                    sender_id,
                    notification_type,
                    post_id
                )
                VALUES ($1, $2, 'like', $3)`,
                [postOwnerId, userId, post_id]
            );
        }

        // Get updated like count
        const count = await client.query(
            `SELECT COUNT(*) AS likes_count
             FROM likes
             WHERE post_id = $1`,
            [post_id]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
            message: result.rows.length > 0
                ? "Post liked successfully!"
                : "You have already liked this post.",
            liked: true,
            likes_count: Number(count.rows[0].likes_count)
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Like Post Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// UNLIKE A POST
const unlikePost = async (req, res) => {
    try {
        const userId = req.user.id;
        const { post_id } = req.body;

        if (!post_id || !/^\d+$/.test(String(post_id))) {
            return res.status(400).json({
                message: "A valid post ID is required."
            });
        }

        const result = await pool.query(
            `DELETE FROM likes
             WHERE post_id = $1 AND user_id = $2
             RETURNING id`,
            [post_id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "You have not liked this post."
            });
        }

        const count = await pool.query(
            "SELECT COUNT(*) AS likes_count FROM likes WHERE post_id = $1",
            [post_id]
        );

        return res.status(200).json({
            message: "Post unliked successfully!",
            liked: false,
            likes_count: Number(count.rows[0].likes_count)
        });

    } catch (error) {
        console.error("Unlike Post Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// CHECK WHETHER LOGGED-IN USER LIKED A POST
const checkLikeStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        const { postId } = req.params;

        if (!/^\d+$/.test(postId)) {
            return res.status(400).json({
                message: "Invalid post ID."
            });
        }

        const post = await pool.query(
            "SELECT id FROM posts WHERE id = $1",
            [postId]
        );

        if (post.rows.length === 0) {
            return res.status(404).json({
                message: "Post not found."
            });
        }

        const result = await pool.query(
            `SELECT id FROM likes
             WHERE post_id = $1 AND user_id = $2`,
            [postId, userId]
        );

        return res.status(200).json({
            post_id: postId,
            liked: result.rows.length > 0
        });

    } catch (error) {
        console.error("Check Like Status Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    likePost,
    unlikePost,
    checkLikeStatus
};