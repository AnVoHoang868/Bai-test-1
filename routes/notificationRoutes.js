const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

router.post('/send', notificationController.sendNotifications);

router.get('/status', notificationController.getStatus);

module.exports = router;
