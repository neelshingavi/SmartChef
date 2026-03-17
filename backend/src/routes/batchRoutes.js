const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batchController');
const validate = require('../middlewares/validate');
const { startBatchSchema, submitIngredientSchema, executeStepSchema } = require('../models/validators');

router.post('/start', validate(startBatchSchema), batchController.startBatch);
router.get('/:id/current-step', batchController.getCurrentStep);
router.post('/:id/execute-step', validate(executeStepSchema), batchController.executeStep);
router.get('/:id/progress', batchController.getBatchProgress);

module.exports = router;
