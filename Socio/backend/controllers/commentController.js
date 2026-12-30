
const pool = require("../config/db");

// ADD COMMENT TO A POST

const addComment = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const userId = req.user.id;
        const { post_id, comment_text } = req.body;

        if (!post_id || !/^\d+$/.test(String(post_id))) {
            return res.status(400).json({
                message: "A valid post ID is required."
            });
        }

        if (
            typeof comment_text !== "string" ||
            !comment_text.trim()
        ) {
            return res.status(400).json({
                message: "Comment text is required."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Check post and retrieve its owner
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

        // Insert comment
        const result = await client.query(
            `INSERT INTO comments (
                post_id, user_id, comment_text
            )
            VALUES ($1, $2, $3)
            RETURNING id, post_id, user_id, comment_text, created_at`,
            [post_id, userId, comment_text.trim()]
        );

        const commentId = result.rows[0].id;

        // Notify post owner if another user commented
        if (String(postOwnerId) !== String(userId)) {
            await client.query(
                `INSERT INTO notifications (
                    recipient_id,
                    sender_id,
                    notification_type,
                    post_id,
                    comment_id
                )
                VALUES ($1, $2, 'comment', $3, $4)`,
                [postOwnerId, userId, post_id, commentId]
            );
        }

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(201).json({
            message: "Comment added successfully!",
            comment: result.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Add Comment Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};



// GET ALL COMMENTS FOR A POST
const getPostComments = async (req, res) => {
    try {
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
            `SELECT
                comments.id,
                comments.post_id,
                comments.comment_text,
                comments.created_at,
                users.id AS user_id,
                users.username,
                users.full_name,
                users.profile_image
             FROM comments
             INNER JOIN users
             ON comments.user_id = users.id
             WHERE comments.post_id = $1
             ORDER BY comments.created_at ASC`,
            [postId]
        );

        return res.status(200).json({
            message: "Comments retrieved successfully!",
            totalComments: result.rows.length,
            comments: result.rows
        });

    } catch (error) {
        console.error("Get Comments Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};

// DELETE OWN COMMENT
const deleteComment = async (req, res) => {
    try {
        const { commentId } = req.params;
        const userId = req.user.id;

        if (!/^\d+$/.test(commentId)) {
            return res.status(400).json({
                message: "Invalid comment ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM comments
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [commentId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Comment not found or you are not authorized to delete it."
            });
        }

        return res.status(200).json({
            message: "Comment deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Comment Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};

module.exports = {
    addComment,
    getPostComments,
    deleteComment
};
