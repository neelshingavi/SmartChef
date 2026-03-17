const Joi = require('joi');

/* ---------- Recipe ---------- */
const createRecipeSchema = Joi.object({
    name: Joi.string().required(),
    description: Joi.string().allow('', null).optional(),
    base_quantity: Joi.number().integer().positive().required(),
    ingredients: Joi.array()
        .items(
            Joi.object({
                name: Joi.string().required(),
                quantity: Joi.number().positive().required(),
                unit: Joi.string().required(),
            })
        )
        .min(1)
        .required(),
    steps: Joi.array()
        .items(
            Joi.object({
                step_number: Joi.number().integer().positive().required(),
                instruction: Joi.string().required(),
                action_type: Joi.string().valid('ADD_INGREDIENT', 'MIX', 'HEAT', 'WAIT').required(),
                ingredient_name: Joi.string().allow('', null).optional(),
                expected_quantity: Joi.number().positive().allow(null).optional(),
                expected_unit: Joi.string().allow('', null).optional(),
                temperature: Joi.number().allow(null).optional(),
                duration_seconds: Joi.number().integer().positive().allow(null).optional(),
            })
        )
        .min(1)
        .required(),
});

/* ---------- Scale Recipe ---------- */
const scaleRecipeSchema = Joi.object({
    recipe_id: Joi.number().integer().positive().required(),
    target_quantity: Joi.number().positive().required(),
});



/* ---------- Batch Simulator ---------- */
const startBatchSchema = Joi.object({
    recipe_id: Joi.number().integer().positive().required(),
    target_quantity: Joi.number().positive().required(),
});

const submitIngredientSchema = Joi.object({
    ingredient_id: Joi.number().integer().positive().required(),
    actual_quantity: Joi.number().min(0).required(),
});

const executeStepSchema = Joi.object({
    step_number: Joi.number().integer().positive().required(),
    ingredient_id: Joi.number().integer().positive().allow(null, '').optional(),
    actual_quantity: Joi.number().min(0).allow(null, '').optional(),
    action_taken: Joi.string().required(),
});

module.exports = {
    createRecipeSchema,
    scaleRecipeSchema,
    startBatchSchema,
    submitIngredientSchema,
    executeStepSchema,
};
