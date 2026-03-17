/**
 * Validates the sequence and structure of recipe steps loosely tied to the recipe creation.
 */

function validateSteps(steps) {
    if (!steps || steps.length === 0) {
        throw new Error('A recipe must have at least one step.');
    }

    // Sort to check sequentiality
    const sortedSteps = [...steps].sort((a, b) => a.step_number - b.step_number);

    for (let i = 0; i < sortedSteps.length; i++) {
        const expectedStepNumber = i + 1;
        const step = sortedSteps[i];

        if (step.step_number !== expectedStepNumber) {
            throw new Error(`Steps must be sequential. Missing or duplicate step number ${expectedStepNumber}.`);
        }

        if (step.action_type === 'ADD_INGREDIENT') {
            if (!step.ingredient_name) {
                throw new Error(`Step ${step.step_number} is 'ADD_INGREDIENT' but missing 'ingredient_name'.`);
            }
        }
    }

    return sortedSteps;
}

/**
 * Maps the abstract ingredient names strictly to their database matched ID arrays.
 */
function mapIngredientsToSteps(steps, mappedIngredientsList) {
    return steps.map(step => {
        let ingredient_id = null;

        if (step.ingredient_name) {
            const match = mappedIngredientsList.find(i => i.name.toLowerCase() === step.ingredient_name.toLowerCase());
            if (!match) {
                throw new Error(`Step ${step.step_number} references ingredient '${step.ingredient_name}', which is not in the recipe ingredients list.`);
            }
            ingredient_id = match.ingredient_id; // from insertion sequence
        }

        return {
            ...step,
            ingredient_id
        };
    });
}

module.exports = { validateSteps, mapIngredientsToSteps };
