const express = require('express');
const aiController = require('../controllers/aiController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.post('/explain', aiController.explainLogs);

module.exports = router;
