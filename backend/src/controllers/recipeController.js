const recipeService = require('../services/recipeService');
const { scaleRecipe } = require('../services/scalingService');

exports.createRecipe = async (req, res, next) => {
    try {
        const recipe = await recipeService.createRecipe(req.body);
        res.status(201).json({ success: true, data: recipe });
    } catch (err) {
        next(err);
    }
};

exports.getRecipes = async (_req, res, next) => {
    try {
        const recipes = await recipeService.getAllRecipes();
        res.json({ success: true, data: recipes });
    } catch (err) {
        next(err);
    }
};

exports.getRecipeById = async (req, res, next) => {
    try {
        const recipe = await recipeService.getRecipeById(req.params.id);
        if (!recipe) {
            return res.status(404).json({ success: false, error: 'Recipe not found' });
        }
        res.json({ success: true, data: recipe });
    } catch (err) {
        next(err);
    }
};

exports.scaleRecipe = async (req, res, next) => {
    try {
        const result = await scaleRecipe(req.body.recipe_id, req.body.target_quantity);
        res.json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
};

exports.updateRecipe = async (req, res, next) => {
    try {
        const recipe = await recipeService.updateRecipe(req.params.id, req.body);
        res.json({ success: true, data: recipe });
    } catch (err) {
        if (err.message === 'Recipe not found') {
            return res.status(404).json({ success: false, error: 'Recipe not found' });
        }
        next(err);
    }
};

exports.deleteRecipe = async (req, res, next) => {
    try {
        await recipeService.deleteRecipe(req.params.id);
        res.json({ success: true, message: 'Recipe deleted' });
    } catch (err) {
        if (err.message === 'Recipe not found') {
            return res.status(404).json({ success: false, error: 'Recipe not found' });
        }
        next(err);
    }
};
