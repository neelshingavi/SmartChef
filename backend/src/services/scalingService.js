const pool = require('../config/db');

/**
 * Scale a recipe's ingredients to match target_quantity.
 *
 * Formula: scaled_qty = original_qty × (target_quantity / base_quantity)
 */
async function scaleRecipe(recipeId, targetQuantity) {
    // 1. Get recipe base info
    const recipeRes = await pool.query('SELECT * FROM recipes WHERE id = $1', [recipeId]);
    if (recipeRes.rows.length === 0) {
        const err = new Error(`Recipe with id ${recipeId} not found`);
        err.statusCode = 404;
        throw err;
    }
    const recipe = recipeRes.rows[0];

    // 2. Get ingredients for this recipe
    const ingredientRes = await pool.query(
        `SELECT ri.quantity, ri.is_critical, i.name, i.unit
     FROM recipe_ingredients ri
     JOIN ingredients i ON i.id = ri.ingredient_id
     WHERE ri.recipe_id = $1
     ORDER BY ri.id`,
        [recipeId]
    );

    const scaleFactor = targetQuantity / parseFloat(recipe.base_quantity);

    // 3. Compute scaled amounts
    const scaledIngredients = ingredientRes.rows.map((ing) => ({
        name: ing.name,
        unit: ing.unit,
        original_quantity: parseFloat(ing.quantity),
        scaled_quantity: Math.round(parseFloat(ing.quantity) * scaleFactor * 100) / 100,
        is_critical: ing.is_critical,
    }));

    return {
        recipe: {
            id: recipe.id,
            name: recipe.name,
            base_quantity: parseFloat(recipe.base_quantity),
            unit: recipe.unit,
        },
        target_quantity: targetQuantity,
        scale_factor: Math.round(scaleFactor * 100) / 100,
        ingredients: scaledIngredients,
    };
}

module.exports = { scaleRecipe };
