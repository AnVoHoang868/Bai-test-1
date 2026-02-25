const notificationService = require('../services/notificationService');
const logService = require('../services/logService');

function sendNotifications(req, res, next) {
    try {
        const { notifications } = req.body;

        // Validate input
        if (!notifications || !Array.isArray(notifications)) {
            return res.status(400).json({
                success: false,
                message: 'notifications must be an array',
            });
        }

        if (notifications.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'notifications array must not be empty',
            });
        }

        // Validate each notification
        const errors = [];
        notifications.forEach((n, i) => {
            if (!n.orderId) errors.push(`notifications[${i}].orderId is required`);
            if (!n.email) errors.push(`notifications[${i}].email is required`);
            if (!n.status) errors.push(`notifications[${i}].status is required`);
        });

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors,
            });
        }

        // Enqueue for async processing
        const queueStatus = notificationService.enqueue(notifications);

        return res.status(202).json({
            success: true,
            message: `${notifications.length} notification(s) enqueued for processing`,
            queue: queueStatus,
        });
    } catch (error) {
        next(error);
    }
}

async function getStatus(req, res, next) {
    try {
        const queueStatus = notificationService.getStatus();
        const recentLogs = await logService.getLogEntries();

        // Return last 50 log entries
        const last50 = recentLogs.slice(-50);

        return res.status(200).json({
            success: true,
            queue: queueStatus,
            recentLogs: last50,
            totalLogEntries: recentLogs.length,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { sendNotifications, getStatus };
