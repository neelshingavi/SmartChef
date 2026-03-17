const batchService = require('../services/batchService');
const stepService = require('../services/stepService');

exports.startBatch = async (req, res, next) => {
    try {
        const result = await batchService.startBatch(req.body);
        res.status(201).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.submitIngredientUsage = async (req, res, next) => {
    try {
        const batch_id = req.params.id;
        const result = await batchService.submitIngredientUsage(batch_id, req.body);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const stepExecutionService = require('../services/stepExecutionService');

exports.getCurrentStep = async (req, res, next) => {
    try {
        const batch_id = req.params.id;
        const result = await stepExecutionService.getCurrentStep(batch_id);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.executeStep = async (req, res, next) => {
    try {
        const batch_id = req.params.id;
        const result = await stepExecutionService.executeStep(batch_id, req.body);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.getBatchProgress = async (req, res, next) => {
    try {
        const batch_id = req.params.id;
        const result = await stepExecutionService.getBatchProgress(batch_id);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};
