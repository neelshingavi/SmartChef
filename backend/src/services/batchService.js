const db = require('../config/db');

async function startBatch({ recipe_id, target_quantity }) {
    const client = await db.connect();
    try {
        await client.query('BEGIN');

        // Fetch recipe base quantity
        const recipeRes = await client.query('SELECT base_quantity FROM recipes WHERE id = $1', [recipe_id]);
        if (recipeRes.rows.length === 0) throw new Error('Recipe not found');
        const base_quantity = recipeRes.rows[0].base_quantity;
        const scaleFactor = target_quantity / base_quantity;

        // Fetch ingredients for formula
        const ingRes = await client.query(
            `SELECT ri.ingredient_id, ri.quantity, i.name, i.unit 
             FROM recipe_ingredients ri 
             JOIN ingredients i ON ri.ingredient_id = i.id 
             WHERE ri.recipe_id = $1`,
            [recipe_id]
        );

        // Create batch
        const batchRes = await client.query(
            'INSERT INTO batches (recipe_id, target_quantity, status, current_step) VALUES ($1, $2, $3, $4) RETURNING *',
            [recipe_id, target_quantity, 'IN_PROGRESS', 1]
        );
        const batch = batchRes.rows[0];

        // Insert scaled ingredients into batch_ingredients
        const scaledIngredients = [];
        for (let ing of ingRes.rows) {
            const expected = ing.quantity * scaleFactor;
            await client.query(
                `INSERT INTO batch_ingredients (batch_id, ingredient_id, expected_quantity) VALUES ($1, $2, $3)`,
                [batch.id, ing.ingredient_id, expected]
            );
            scaledIngredients.push({
                ingredient_id: ing.ingredient_id,
                name: ing.name,
                unit: ing.unit,
                expected_quantity: expected
            });
        }

        await client.query('COMMIT');
        return { batch_id: batch.id, scaled_ingredients: scaledIngredients };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function submitIngredientUsage(batch_id, { ingredient_id, actual_quantity }) {
    const client = await db.connect();
    try {
        await client.query('BEGIN');

        const biRes = await client.query(
            'SELECT expected_quantity FROM batch_ingredients WHERE batch_id = $1 AND ingredient_id = $2',
            [batch_id, ingredient_id]
        );
        if (biRes.rows.length === 0) throw new Error('Ingredient not part of batch');
        const expected = biRes.rows[0].expected_quantity;

        const deviation_percentage = ((actual_quantity - expected) / expected) * 100;
        const absDev = Math.abs(deviation_percentage);

        let status = 'OK';
        if (absDev > 10) status = 'ERROR';
        else if (absDev >= 5) status = 'WARNING';

        await client.query(
            `UPDATE batch_ingredients SET actual_quantity = $1, deviation_percentage = $2, status = $3 
             WHERE batch_id = $4 AND ingredient_id = $5`,
            [actual_quantity, deviation_percentage, status, batch_id, ingredient_id]
        );

        await client.query('COMMIT');

        let impact = null;
        if (status === 'ERROR') impact = 'Critical deviation detected. Adjustments needed.';
        else if (status === 'WARNING') impact = 'Moderate deviation. Taste or texture might be affected.';
        else impact = 'Within acceptable limits.';

        return { ingredient_id, expected, actual_quantity, deviation_percentage, status, impact };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function getBatchStatus(batch_id) {
    const batchRes = await db.query('SELECT * FROM batches WHERE id = $1', [batch_id]);
    if (batchRes.rows.length === 0) throw new Error('Batch not found');
    const batch = batchRes.rows[0];

    const ingRes = await db.query(
        `SELECT bi.*, i.name, i.unit FROM batch_ingredients bi 
         JOIN ingredients i ON bi.ingredient_id = i.id 
         WHERE bi.batch_id = $1`,
        [batch_id]
    );

    let errors = 0;
    let warnings = 0;
    ingRes.rows.forEach(i => {
        if (i.status === 'ERROR') errors++;
        else if (i.status === 'WARNING') warnings++;
    });

    let risk = 'LOW';
    if (errors > 0) risk = 'HIGH';
    else if (warnings > 0) risk = 'MEDIUM';

    return {
        batch_id: batch.id,
        recipe_id: batch.recipe_id,
        target_quantity: batch.target_quantity,
        current_step: batch.current_step,
        status: batch.status,
        overall_risk: risk,
        ingredients: ingRes.rows
    };
}

module.exports = { startBatch, submitIngredientUsage, getBatchStatus };
