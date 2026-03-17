/**
 * Validation constraints for individual steps
 */

function validateIngredientMatch(expectedIngredientId, providedIngredientId) {
    if (expectedIngredientId && !providedIngredientId) {
        throw new Error('This step requires an ingredient to be added.');
    }
    if (expectedIngredientId !== providedIngredientId) {
        throw new Error('Incorrect ingredient used for this step.');
    }
}

function validateQuantity(expectedQty, providedQty) {
    if (expectedQty && (providedQty === undefined || providedQty === null)) {
        throw new Error('Quantity must be provided for this step.');
    }
    if (providedQty <= 0) {
        throw new Error('Quantity must be positive.');
    }
}

module.exports = { validateIngredientMatch, validateQuantity };
