const pool = require("../config/db");

// Get all notifications for logged-in user
const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT
                notifications.id,
                notifications.notification_type,
                notifications.post_id,
                notifications.comment_id,
                notifications.reel_id,
                notifications.is_read,
                notifications.created_at,

                users.id AS sender_id,
                users.username AS sender_username,
                users.full_name AS sender_full_name,
                users.profile_image AS sender_profile_image

             FROM notifications

             INNER JOIN users
             ON notifications.sender_id = users.id

             WHERE notifications.recipient_id = $1

             ORDER BY notifications.created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            message: "Notifications retrieved successfully!",
            totalNotifications: result.rows.length,
            notifications: result.rows
        });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// Get unread notification count
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT COUNT(*) AS unread_count
             FROM notifications
             WHERE recipient_id = $1
             AND is_read = FALSE`,
            [userId]
        );

        return res.status(200).json({
            message: "Unread notification count retrieved successfully!",
            unreadCount: result.rows[0].unread_count
        });

    } catch (error) {
        console.error("Get Unread Count Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// Mark notification as read
const markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        if (!/^\d+$/.test(notificationId)) {
            return res.status(400).json({
                message: "Invalid notification ID."
            });
        }

        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE id = $1
             AND recipient_id = $2
             RETURNING id, is_read`,
            [notificationId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            message: "Notification marked as read successfully!",
            notification: result.rows[0]
        });

    } catch (error) {
        console.error("Mark Notification Read Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


// Delete notification
const deleteNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;
        const userId = req.user.id;

        if (!/^\d+$/.test(notificationId)) {
            return res.status(400).json({
                message: "Invalid notification ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM notifications
             WHERE id = $1
             AND recipient_id = $2
             RETURNING id`,
            [notificationId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            message: "Notification deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Notification Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    getNotifications,
    getUnreadCount,
    markNotificationAsRead,
    deleteNotification
};