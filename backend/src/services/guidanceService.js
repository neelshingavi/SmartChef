/**
 * Generate logical guidance based on parsed deviation bounds or actions.
 */

function generateDeviationGuidance(ingredientName, percentage) {
    if (Math.abs(percentage) < 5) return { severity: 'INFO', message: 'Perfect ratio!' };

    const isExcess = percentage > 0;
    let message = '';

    if (ingredientName.toLowerCase().includes('flour')) {
        message = isExcess ? 'Dense texture risk. Add a tiny splash of water if needed.' : 'Dough might be too wet.';
    } else if (ingredientName.toLowerCase().includes('sugar')) {
        message = isExcess ? 'Caramelization risk: Might burn faster.' : 'Poor caramelization. May lack sweetness.';
    } else if (ingredientName.toLowerCase().includes('water') || ingredientName.toLowerCase().includes('milk')) {
        message = isExcess ? 'Runny consistency risk.' : 'Dry mixture risk. Watch bake time closely.';
    } else {
        message = isExcess ? 'Reduce slightly in next similar recipe.' : 'Ensure full measure next time.';
    }

    return {
        severity: Math.abs(percentage) > 10 ? 'CRITICAL' : 'WARNING',
        message
    };
}

function generateStepGuidance({ action_type, ingredient_name, deviation }) {
    if (deviation && Math.abs(deviation.percentage) >= 5) {
        return generateDeviationGuidance(ingredient_name || 'Ingredient', deviation.percentage);
    }

    switch (action_type) {
        case 'ADD_INGREDIENT': return { severity: 'INFO', message: 'Add slowly and measure accurately.' };
        case 'MIX': return { severity: 'INFO', message: 'Ensure uniform mixture before next step.' };
        case 'HEAT':
        case 'BAKE': return { severity: 'WARNING', message: 'Maintain stable temperature.' };
        case 'WAIT': return { severity: 'INFO', message: 'Do not disturb during resting phase.' };
        default: return { severity: 'INFO', message: 'Follow standard protocol.' };
    }
}

module.exports = { generateStepGuidance, generateDeviationGuidance };
