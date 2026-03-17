const pool = require('../config/db');
const stepService = require('./stepService');

/**
 * Create a recipe workflow containing nested ingredients and steps natively ordered.
 */
async function createRecipe(recipeData) {
  const { name, description, base_quantity, ingredients, steps } = recipeData;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Core Recipe Creation
    const recipeRes = await client.query(
      'INSERT INTO recipes (name, description, base_quantity) VALUES ($1, $2, $3) RETURNING id, name, description, base_quantity',
      [name, description || null, base_quantity]
    );
    const recipe = recipeRes.rows[0];

    // 2. Insert ingredients intelligently mapped over conflict constraints
    const mappedIngredientsList = [];

    for (const ing of ingredients) {
      let ingredientRes = await client.query('SELECT id, name, unit FROM ingredients WHERE name = $1', [ing.name]);

      let ingredientId;
      if (ingredientRes.rows.length > 0) {
        ingredientId = ingredientRes.rows[0].id;
      } else {
        const newIngRes = await client.query(
          'INSERT INTO ingredients (name, unit) VALUES ($1, $2) RETURNING id',
          [ing.name, ing.unit]
        );
        ingredientId = newIngRes.rows[0].id;
      }

      // Create explicit relation tying scaled baseline requirements over Recipe Node
      await client.query(
        'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_recipe_ingredient DO NOTHING',
        [recipe.id, ingredientId, ing.quantity]
      );

      mappedIngredientsList.push({
        name: ing.name,
        ingredient_id: ingredientId,
        quantity: ing.quantity,
        unit: ing.unit,
      });
    }

    // 3. Step validation matching constraint map
    const validatedSteps = stepService.validateSteps(steps);
    const validatedStepsWithIds = stepService.mapIngredientsToSteps(validatedSteps, mappedIngredientsList);

    // 4. Inject execution iterations locally bound
    for (const step of validatedStepsWithIds) {
      await client.query(
        `INSERT INTO recipe_steps 
                (recipe_id, step_number, instruction, action_type, ingredient_id, expected_quantity, expected_unit, temperature, duration_seconds) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          recipe.id, step.step_number, step.instruction, step.action_type,
          step.ingredient_id, step.expected_quantity || null,
          step.expected_unit || null, step.temperature || null,
          step.duration_seconds || null
        ]
      );
    }

    await client.query('COMMIT');

    // Abstracted rendering tree
    return {
      ...recipe,
      ingredients: mappedIngredientsList,
      steps: validatedStepsWithIds
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * List all recipe abstractions (Overview map)
 */
async function getAllRecipes() {
  const query = `
    SELECT 
      r.id, 
      r.name, 
      r.description,
      r.base_quantity
    FROM recipes r
    ORDER BY r.id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

/**
 * Plumb explicit Recipe node expanding nested arrays structurally matching Step iterators securely.
 */
async function getRecipeById(id) {
  const recipeQuery = 'SELECT id, name, description, base_quantity FROM recipes WHERE id = $1';
  const rRes = await pool.query(recipeQuery, [id]);
  if (rRes.rows.length === 0) return null;
  const recipe = rRes.rows[0];

  // Ingredients
  const ingRes = await pool.query(`
        SELECT i.name, ri.quantity, i.unit 
        FROM recipe_ingredients ri
        JOIN ingredients i ON ri.ingredient_id = i.id
        WHERE ri.recipe_id = $1
    `, [id]);

  // Steps natively mapped mapping nested abstractions locally where required via SQL explicit bindings
  const stepRes = await pool.query(`
        SELECT rs.step_number, rs.instruction, rs.action_type, 
               i.name as ingredient, rs.expected_quantity, rs.expected_unit,
               rs.temperature, rs.duration_seconds
        FROM recipe_steps rs
        LEFT JOIN ingredients i ON rs.ingredient_id = i.id
        WHERE rs.recipe_id = $1
        ORDER BY rs.step_number ASC
    `, [id]);

  return {
    ...recipe,
    ingredients: ingRes.rows,
    steps: stepRes.rows
  };
}

module.exports = { createRecipe, getAllRecipes, getRecipeById };
