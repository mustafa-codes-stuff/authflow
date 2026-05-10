const aiService = require('../services/ai/aiService');

exports.explainLogs = async (req, res, next) => {
  try {
    const { logs } = req.body;
    
    if (!logs || !Array.isArray(logs) || logs.length === 0) {
      return res.status(400).json({ error: 'Please provide an array of logs to analyze.' });
    }

    const explanation = await aiService.explainLogs(logs);
    res.status(200).json(explanation); // { rootCause, explanation, suggestedFix }
  } catch (err) {
    next(err);
  }
};
