const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    getNotifications,
    getUnreadCount,
    markNotificationAsRead,
    deleteNotification
} = require("../controllers/notificationController");

// Get all notifications
router.get("/", verifyToken, getNotifications);

// Get unread notification count
router.get("/unread-count", verifyToken, getUnreadCount);

// Mark notification as read
router.put("/:notificationId/read", verifyToken, markNotificationAsRead);

// Delete notification
router.delete("/:notificationId", verifyToken, deleteNotification);

module.exports = router;