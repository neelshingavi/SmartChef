const db = require('../config/db');
const { validateIngredientMatch, validateQuantity } = require('./validationService');
const { generateStepGuidance } = require('./guidanceService');

/**
 * Validate Step Order
 */
async function validateStepOrder(client, batch_id, requested_step_number) {
    const batchRes = await client.query('SELECT current_step, status, recipe_id FROM batches WHERE id = $1', [batch_id]);
    if (batchRes.rows.length === 0) throw new Error('Batch not found');
    const batch = batchRes.rows[0];

    if (batch.status === 'COMPLETED') throw new Error('Batch already completed');
    if (batch.current_step !== requested_step_number) {
        throw new Error(`Out of order step execution. Expected step ${batch.current_step}, got ${requested_step_number}`);
    }
    return batch;
}

/**
 * Compute Deviation %
 */
function computeDeviation(actual, expected) {
    if (!expected) return 0;
    return ((actual - expected) / expected) * 100;
}

/**
 * Get context block for UI rendering
 */
async function getCurrentStep(batch_id) {
    const batchRes = await db.query('SELECT recipe_id, current_step, status FROM batches WHERE id = $1', [batch_id]);
    if (batchRes.rows.length === 0) throw new Error('Batch not found');
    const batch = batchRes.rows[0];

    if (batch.status === 'COMPLETED') {
        return { step_number: null, status: 'COMPLETED', message: 'Cooking batch finished.' };
    }

    const stepRes = await db.query(
        `SELECT rs.*, i.name as ingredient_name, bi.expected_quantity as scaled_qty 
         FROM recipe_steps rs 
         LEFT JOIN ingredients i ON rs.ingredient_id = i.id 
         LEFT JOIN batch_ingredients bi ON bi.batch_id = $1 AND bi.ingredient_id = rs.ingredient_id
         WHERE rs.recipe_id = $2 AND rs.step_number = $3`,
        [batch_id, batch.recipe_id, batch.current_step]
    );

    if (stepRes.rows.length === 0) {
        await db.query('UPDATE batches SET status = $1 WHERE id = $2', ['COMPLETED', batch_id]);
        return { step_number: null, status: 'COMPLETED', message: 'All steps completed.' };
    }
    const step = stepRes.rows[0];

    return {
        step_number: step.step_number,
        instruction: step.instruction,
        action_type: step.action_type,
        ingredient_required: step.ingredient_name ? {
            id: step.ingredient_id,
            name: step.ingredient_name,
            expected_quantity: step.scaled_qty,
            unit: step.expected_unit
        } : null
    };
}

/**
 * Perform Transition securely
 */
async function executeStep(batch_id, { step_number, ingredient_id, actual_quantity, action_taken }) {
    const client = await db.connect();
    try {
        await client.query('BEGIN');

        // 1. Force state machine context
        const batch = await validateStepOrder(client, batch_id, step_number);

        // 2. Fetch full Step definition bound contextually vs the Batch Scaled parameters
        const stepRes = await client.query(
            `SELECT rs.*, i.name as ingredient_name, bi.expected_quantity as scaled_expected_qty 
             FROM recipe_steps rs 
             LEFT JOIN ingredients i ON rs.ingredient_id = i.id
             LEFT JOIN batch_ingredients bi ON bi.batch_id = $1 AND bi.ingredient_id = rs.ingredient_id
             WHERE rs.recipe_id = $2 AND rs.step_number = $3`,
            [batch_id, batch.recipe_id, step_number]
        );
        const step = stepRes.rows[0];

        let deviationPercentage = null;
        let execStatus = 'OK';

        // 3. Conditional Ingredient Checks
        if (step.action_type === 'ADD_INGREDIENT') {
            validateIngredientMatch(step.ingredient_id, ingredient_id);
            validateQuantity(step.scaled_expected_qty, actual_quantity);

            deviationPercentage = computeDeviation(actual_quantity, step.scaled_expected_qty);
            const absDev = Math.abs(deviationPercentage);
            if (absDev > 10) execStatus = 'ERROR';
            else if (absDev >= 5) execStatus = 'WARNING';
        }

        // 4. Log Execution Record
        await client.query(
            `INSERT INTO batch_step_execution 
             (batch_id, step_id, step_number, ingredient_id, expected_quantity, actual_quantity, deviation_percentage, status, action_taken) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [batch_id, step.id, step_number, ingredient_id || null, step.scaled_expected_qty || null, actual_quantity || null, deviationPercentage, execStatus, action_taken]
        );

        // 5. Generate Dynamic Guide text
        const guidance = generateStepGuidance({
            action_type: step.action_type,
            ingredient_name: step.ingredient_name,
            deviation: deviationPercentage !== null ? { percentage: deviationPercentage } : null
        });

        // 6. Transition State Iterator
        const nextStepCheck = await client.query(
            'SELECT id FROM recipe_steps WHERE recipe_id = $1 AND step_number = $2',
            [batch.recipe_id, step_number + 1]
        );

        let newStatus = nextStepCheck.rows.length === 0 ? 'COMPLETED' : 'IN_PROGRESS';
        await client.query('UPDATE batches SET current_step = $1, status = $2 WHERE id = $3', [step_number + 1, newStatus, batch_id]);

        await client.query('COMMIT');

        return {
            success: true,
            execution_status: execStatus,
            deviation_percentage: deviationPercentage,
            guidance,
            next_state: newStatus
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function getBatchProgress(batch_id) {
    const batchRes = await db.query('SELECT current_step, status FROM batches WHERE id = $1', [batch_id]);
    if (batchRes.rows.length === 0) throw new Error('Batch not found');
    const batch = batchRes.rows[0];

    const execRes = await db.query(
        `SELECT bse.*, rs.instruction, rs.action_type, i.name as ingredient_name 
         FROM batch_step_execution bse
         JOIN recipe_steps rs ON bse.step_id = rs.id
         LEFT JOIN ingredients i ON bse.ingredient_id = i.id
         WHERE bse.batch_id = $1 ORDER BY bse.step_number ASC`,
        [batch_id]
    );

    let errors = 0;
    let warnings = 0;
    execRes.rows.forEach(r => {
        if (r.status === 'ERROR') errors++;
        else if (r.status === 'WARNING') warnings++;
    });

    return {
        current_step: batch.current_step,
        status: batch.status,
        overall_risk: errors > 0 ? 'HIGH' : (warnings > 0 ? 'MEDIUM' : 'LOW'),
        completed_steps: execRes.rows
    };
}

module.exports = { getCurrentStep, executeStep, getBatchProgress };
