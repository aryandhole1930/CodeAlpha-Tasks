
const pool = require("../config/db");

const followUser = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const followerId = req.user.id;
        const { following_id } = req.body;

        if (!following_id || !/^\d+$/.test(String(following_id))) {
            return res.status(400).json({
                message: "A valid user ID is required."
            });
        }

        if (String(followerId) === String(following_id)) {
            return res.status(400).json({
                message: "You cannot follow yourself."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        const user = await client.query(
            "SELECT id FROM users WHERE id = $1",
            [following_id]
        );

        if (user.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                message: "User not found."
            });
        }

        const result = await client.query(
            `INSERT INTO followers (follower_id, following_id)
             VALUES ($1, $2)
             ON CONFLICT (follower_id, following_id) DO NOTHING
             RETURNING id`,
            [followerId, following_id]
        );

        if (result.rows.length > 0) {
            await client.query(
                `INSERT INTO notifications (
                    recipient_id,
                    sender_id,
                    notification_type
                )
                VALUES ($1, $2, 'follow')`,
                [following_id, followerId]
            );
        }

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
            message: result.rows.length > 0
                ? "User followed successfully!"
                : "You are already following this user."
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Follow User Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// UNFOLLOW A USER
const unfollowUser = async (req, res) => {
    try {
        const followerId = req.user.id;
        const { following_id } = req.body;

        if (!following_id || !/^\d+$/.test(String(following_id))) {
            return res.status(400).json({
                message: "A valid user ID is required."
            });
        }

        const result = await pool.query(
            `DELETE FROM followers
             WHERE follower_id = $1 AND following_id = $2
             RETURNING id`,
            [followerId, following_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "You are not following this user."
            });
        }

        return res.status(200).json({
            message: "User unfollowed successfully!",
            following: false
        });

    } catch (error) {
        console.error("Unfollow User Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// CHECK FOLLOW STATUS
const checkFollowStatus = async (req, res) => {
    try {
        const followerId = req.user.id;
        const { userId } = req.params;

        if (!/^\d+$/.test(userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        if (String(followerId) === String(userId)) {
            return res.status(400).json({
                message: "You cannot check follow status for yourself."
            });
        }

        const user = await pool.query(
            "SELECT id FROM users WHERE id = $1",
            [userId]
        );

        if (user.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const result = await pool.query(
            `SELECT id FROM followers
             WHERE follower_id = $1 AND following_id = $2`,
            [followerId, userId]
        );

        return res.status(200).json({
            user_id: userId,
            following: result.rows.length > 0
        });

    } catch (error) {
        console.error("Check Follow Status Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// GET FOLLOWERS LIST
const getFollowers = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!/^\d+$/.test(userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        const user = await pool.query(
            "SELECT id FROM users WHERE id = $1",
            [userId]
        );

        if (user.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const result = await pool.query(
            `SELECT
                users.id,
                users.username,
                users.full_name,
                users.profile_image,
                followers.created_at AS followed_at
             FROM followers
             INNER JOIN users
             ON followers.follower_id = users.id
             WHERE followers.following_id = $1
             ORDER BY followers.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            message: "Followers retrieved successfully!",
            totalFollowers: result.rows.length,
            followers: result.rows
        });

    } catch (error) {
        console.error("Get Followers Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// GET FOLLOWING LIST
const getFollowing = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!/^\d+$/.test(userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        const user = await pool.query(
            "SELECT id FROM users WHERE id = $1",
            [userId]
        );

        if (user.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const result = await pool.query(
            `SELECT
                users.id,
                users.username,
                users.full_name,
                users.profile_image,
                followers.created_at AS followed_at
             FROM followers
             INNER JOIN users
             ON followers.following_id = users.id
             WHERE followers.follower_id = $1
             ORDER BY followers.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            message: "Following list retrieved successfully!",
            totalFollowing: result.rows.length,
            following: result.rows
        });

    } catch (error) {
        console.error("Get Following Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    followUser,
    unfollowUser,
    checkFollowStatus,
    getFollowers,
    getFollowing
};