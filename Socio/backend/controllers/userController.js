
const pool = require("../config/db");

// GET LOGGED-IN USER PROFILE
const getUserProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT 
                id,
                username,
                email,
                full_name,
                bio,
                profile_image,
                created_at
             FROM users
             WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        return res.status(200).json({
            message: "Profile retrieved successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// UPDATE LOGGED-IN USER PROFILE

const updateUserProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { full_name, bio } = req.body;

        if (
            full_name === undefined &&
            bio === undefined &&
            !req.file
        ) {
            return res.status(400).json({
                message: "Please provide at least one field to update."
            });
        }

        const profileImage = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        const result = await pool.query(
            `UPDATE users
             SET
                full_name = COALESCE($1, full_name),
                bio = COALESCE($2, bio),
                profile_image = COALESCE($3, profile_image)
             WHERE id = $4
             RETURNING id, username, email, full_name, bio, profile_image`,
            [
                full_name === undefined ? null : full_name.trim(),
                bio === undefined ? null : bio.trim(),
                profileImage,
                userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        return res.status(200).json({
            message: "Profile updated successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// GET PROFILE STATISTICS
const getProfileStats = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!/^\d+$/.test(userId)) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        const result = await pool.query(
            `SELECT
                users.id AS user_id,
                (SELECT COUNT(*) FROM posts
                 WHERE posts.user_id = users.id) AS total_posts,
                (SELECT COUNT(*) FROM followers
                 WHERE followers.following_id = users.id) AS total_followers,
                (SELECT COUNT(*) FROM followers
                 WHERE followers.follower_id = users.id) AS total_following
             FROM users
             WHERE users.id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        return res.status(200).json({
            message: "Profile statistics retrieved successfully!",
            stats: result.rows[0]
        });

    } catch (error) {
        console.error("Get Profile Stats Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    getUserProfile,
    updateUserProfile,
    getProfileStats
};
