const router = require('express').Router();
const ctrl = require('../controllers/recipeController');
const validate = require('../middlewares/validate');
const { createRecipeSchema, scaleRecipeSchema } = require('../models/validators');

router.post('/', validate(createRecipeSchema), ctrl.createRecipe);
router.get('/', ctrl.getRecipes);
router.get('/:id', ctrl.getRecipeById);

module.exports = router;
