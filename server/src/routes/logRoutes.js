const express = require('express');
const logController = require('../controllers/logController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken); // Protect log routes

router.get('/', logController.getLogs);
router.get('/:userId', logController.getUserLogs);

module.exports = router;
