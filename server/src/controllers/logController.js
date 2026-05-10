const logService = require('../services/logs/logService');

exports.getLogs = async (req, res, next) => {
  try {
    const logs = await logService.getLatestLogs();
    res.status(200).json(logs);
  } catch (err) {
    next(err);
  }
};

exports.getUserLogs = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const logs = await logService.getUserLogs(userId);
    res.status(200).json(logs);
  } catch (err) {
    next(err);
  }
};
