import { useState, useEffect } from 'react';
import { getRecipes, getRecipeById, createRecipe } from '../services/api';

function RecipeDetails({ recipeId, onBack }) {
    const [recipe, setRecipe] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getRecipeById(recipeId)
            .then(res => setRecipe(res.data))
            .finally(() => setLoading(false));
    }, [recipeId]);

    if (loading) return <div className="p-8 text-surface-200">Loading recipe details...</div>;
    if (!recipe) return <div className="p-8 text-red-400">Recipe not found</div>;

    return (
        <div className="glass-card animate-in">
            <button onClick={onBack} className="text-sm font-semibold text-brand-400 mb-6 hover:text-brand-300">
                ← Back to recipes
            </button>
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">{recipe.name}</h2>
                {recipe.description && <p className="text-surface-200/80 mb-2">{recipe.description}</p>}
                <p className="text-sm text-surface-200 font-medium bg-surface-800/50 inline-block px-3 py-1 rounded-full border border-surface-700">
                    Base Quantity: {recipe.base_quantity}
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <h3 className="text-lg font-bold text-white mb-4 border-b border-surface-700/50 pb-2">Ingredients Listing</h3>
                    <ul className="space-y-2">
                        {recipe.ingredients.map((ing, i) => (
                            <li key={i} className="flex justify-between bg-surface-900/50 px-4 py-2.5 rounded-lg border border-surface-700/30">
                                <span className="font-semibold text-white">{ing.name}</span>
                                <span className="text-surface-200">{ing.quantity} {ing.unit}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h3 className="text-lg font-bold text-white mb-4 border-b border-surface-700/50 pb-2">Step-by-Step Workflow</h3>
                    <div className="space-y-4">
                        {recipe.steps.map(step => (
                            <div key={step.step_number} className="relative pl-6 pb-2 border-l border-brand-500/30">
                                <div className="absolute w-3 h-3 bg-brand-500 rounded-full -left-[6.5px] top-1"></div>
                                <span className="text-xs font-bold text-brand-400 uppercase tracking-wide">Step {step.step_number}</span>
                                <h4 className="text-base text-white font-medium mt-0.5">{step.instruction}</h4>

                                <div className="mt-2 flex gap-2 flex-wrap text-xs">
                                    <span className="px-2 py-1 bg-surface-800 rounded text-surface-200 border border-surface-700">
                                        Action: <strong className="text-emerald-400 font-semibold">{step.action_type}</strong>
                                    </span>
                                    {step.ingredient && (
                                        <span className="px-2 py-1 bg-surface-800 rounded text-surface-200 border border-surface-700">
                                            Add: <strong className="text-white">{step.ingredient}</strong> ({step.expected_quantity} {step.expected_unit})
                                        </span>
                                    )}
                                    {step.action_type === 'HEAT' && (
                                        <>
                                            {step.temperature && <span className="px-2 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded">Temp: {step.temperature}°</span>}
                                            {step.duration_seconds && <span className="px-2 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded">Time: {step.duration_seconds}s</span>}
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function RecipeForm({ onSave }) {
    const [form, setForm] = useState({
        name: '', description: '', base_quantity: 1,
        ingredients: [{ name: '', unit: '', quantity: '' }],
        steps: [{ step_number: 1, instruction: '', action_type: 'MIX', ingredient_name: '', expected_quantity: '', expected_unit: '', temperature: '', duration_seconds: '' }]
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const updateIng = (i, key, val) => {
        const updated = [...form.ingredients];
        updated[i] = { ...updated[i], [key]: val };
        setForm(f => ({ ...f, ingredients: updated }));
    };

    const updateStep = (i, key, val) => {
        const updated = [...form.steps];
        updated[i] = { ...updated[i], [key]: val };
        setForm(f => ({ ...f, steps: updated }));
    };

    const handleIngredientAdd = () => setForm(f => ({ ...f, ingredients: [...f.ingredients, { name: '', unit: '', quantity: '' }] }));
    const handleIngredientRemove = (i) => setForm(f => ({ ...f, ingredients: f.ingredients.filter((_, idx) => idx !== i) }));

    const handleStepAdd = () => setForm(f => ({
        ...f,
        steps: [...f.steps, { step_number: f.steps.length + 1, instruction: '', action_type: 'MIX', ingredient_name: '', expected_quantity: '', expected_unit: '', temperature: '', duration_seconds: '' }]
    }));
    const handleStepRemove = (i) => {
        const remaining = form.steps.filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, step_number: idx + 1 }));
        setForm(f => ({ ...f, steps: remaining }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const payload = {
                name: form.name,
                description: form.description,
                base_quantity: parseInt(form.base_quantity),
                ingredients: form.ingredients.map(ing => ({
                    ...ing,
                    quantity: parseFloat(ing.quantity),
                })),
                steps: form.steps.map(step => {
                    const cleanStep = {
                        step_number: step.step_number,
                        instruction: step.instruction,
                        action_type: step.action_type
                    };
                    if (step.action_type === 'ADD_INGREDIENT') {
                        cleanStep.ingredient_name = step.ingredient_name;
                        cleanStep.expected_quantity = parseFloat(step.expected_quantity) || null;
                        cleanStep.expected_unit = step.expected_unit || null;
                    }
                    if (step.action_type === 'HEAT') {
                        cleanStep.temperature = parseFloat(step.temperature) || null;
                        cleanStep.duration_seconds = parseInt(step.duration_seconds) || null;
                    }
                    return cleanStep;
                })
            };

            await createRecipe(payload);
            setForm({
                name: '', description: '', base_quantity: 1,
                ingredients: [{ name: '', unit: '', quantity: '' }],
                steps: [{ step_number: 1, instruction: '', action_type: 'MIX', ingredient_name: '', expected_quantity: '', expected_unit: '', temperature: '', duration_seconds: '' }]
            });
            onSave?.();
        } catch (err) {
            setError(err.response?.data?.details?.join(', ') || err.response?.data?.error || 'Failed to save recipe');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="glass-card animate-in space-y-8">
            <h3 className="text-xl font-bold text-white border-b border-surface-700/50 pb-4">Draft New Workflow Recipe</h3>
            {error && <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-sm font-medium">{error}</div>}

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-surface-200/60 mb-1">Recipe Name *</label>
                    <input type="text" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl bg-surface-900 border border-surface-700/50 text-white focus:outline-none focus:border-brand-500" placeholder="e.g. Classic Margherita Pizza" />
                </div>
                <div className="col-span-1">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-surface-200/60 mb-1">Base Logic Qty *</label>
                    <input type="number" required min="1" value={form.base_quantity} onChange={e => setForm(f => ({ ...f, base_quantity: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl bg-surface-900 border border-surface-700/50 text-white focus:outline-none focus:border-brand-500" />
                </div>
                <div className="col-span-1 md:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-surface-200/60 mb-1">Description (Optional)</label>
                    <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl bg-surface-900 border border-surface-700/50 text-white focus:outline-none focus:border-brand-500 resize-none h-20" placeholder="Authentic napoletana dough formula..." />
                </div>
            </div>

            {/* Ingredients Phase */}
            <div>
                <div className="flex justify-between items-center mb-4 border-b border-surface-700/30 pb-2">
                    <h4 className="text-md font-bold text-white uppercase tracking-wider">Baseline Ingredients</h4>
                    <button type="button" onClick={handleIngredientAdd} className="text-xs px-3 py-1.5 rounded-lg bg-surface-800 text-brand-300 font-semibold border border-surface-700 hover:bg-surface-700">+ Add Resource</button>
                </div>
                <div className="space-y-3">
                    {form.ingredients.map((ing, idx) => (
                        <div key={idx} className="flex gap-3 items-center">
                            <input type="text" required placeholder="Ingredient (e.g. Flour)" value={ing.name} onChange={e => updateIng(idx, 'name', e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-surface-900 border border-surface-700/50 text-sm text-white focus:outline-none focus:border-brand-500" />
                            <input type="number" step="0.01" required placeholder="Qty" value={ing.quantity} onChange={e => updateIng(idx, 'quantity', e.target.value)} className="w-24 px-3 py-2 rounded-lg bg-surface-900 border border-surface-700/50 text-sm text-white focus:outline-none focus:border-brand-500" />
                            <input type="text" required placeholder="Unit (e.g. g, L)" value={ing.unit} onChange={e => updateIng(idx, 'unit', e.target.value)} className="w-24 px-3 py-2 rounded-lg bg-surface-900 border border-surface-700/50 text-sm text-white focus:outline-none focus:border-brand-500" />
                            <button type="button" onClick={() => handleIngredientRemove(idx)} disabled={form.ingredients.length === 1} className="text-red-400 opacity-60 hover:opacity-100 disabled:opacity-20 flex-shrink-0 w-8 flex justify-center text-xl font-bold">×</button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Workflow Builder Phase */}
            <div>
                <div className="flex justify-between items-center mb-4 border-b border-surface-700/30 pb-2">
                    <h4 className="text-md font-bold text-brand-400 uppercase tracking-wider">Step-By-Step Executions</h4>
                    <button type="button" onClick={handleStepAdd} className="text-xs px-3 py-1.5 rounded-lg bg-brand-500/20 text-brand-300 font-bold hover:bg-brand-500/30">+ Append Event</button>
                </div>

                <div className="space-y-4">
                    {form.steps.map((step, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-surface-800/40 border border-surface-700 relative">
                            <div className="flex gap-4 items-start flex-col lg:flex-row">
                                <div className="flex items-center gap-3">
                                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-700 text-white font-bold text-sm flex items-center justify-center">
                                        {step.step_number}
                                    </span>
                                    <select value={step.action_type} onChange={e => updateStep(idx, 'action_type', e.target.value)} className="bg-surface-900 border border-surface-600 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-brand-400">
                                        <option value="ADD_INGREDIENT">ADD_INGREDIENT</option>
                                        <option value="MIX">MIX</option>
                                        <option value="HEAT">HEAT</option>
                                        <option value="WAIT">WAIT</option>
                                    </select>
                                </div>

                                <input type="text" required placeholder="Direct instruction..." value={step.instruction} onChange={e => updateStep(idx, 'instruction', e.target.value)} className="flex-1 w-full lg:w-auto px-4 py-2 rounded-lg bg-surface-900 border border-surface-600 focus:outline-none focus:border-brand-500 text-sm text-white text-medium" />

                                <button type="button" onClick={() => handleStepRemove(idx)} disabled={form.steps.length === 1} className="absolute right-3 top-3 lg:static lg:right-auto lg:top-auto text-red-400 opacity-60 hover:opacity-100 disabled:opacity-20 text-lg font-bold leading-none">×</button>
                            </div>

                            {/* Sub-Variables rendered dynamically */}
                            {step.action_type === 'ADD_INGREDIENT' && (
                                <div className="mt-4 pl-11 flex gap-3 flex-wrap">
                                    <input type="text" required placeholder="Explicit Ingredient Name" value={step.ingredient_name} onChange={e => updateStep(idx, 'ingredient_name', e.target.value)} className="flex-1 min-w-[150px] px-3 py-1.5 rounded-lg bg-surface-900/40 border border-surface-700 text-xs text-brand-200 focus:outline-none" />
                                    <input type="number" step="0.01" required placeholder="Qty" value={step.expected_quantity} onChange={e => updateStep(idx, 'expected_quantity', e.target.value)} className="w-20 px-3 py-1.5 rounded-lg bg-surface-900/40 border border-surface-700 text-xs text-brand-200 focus:outline-none" />
                                    <input type="text" required placeholder="Unit" value={step.expected_unit} onChange={e => updateStep(idx, 'expected_unit', e.target.value)} className="w-20 px-3 py-1.5 rounded-lg bg-surface-900/40 border border-surface-700 text-xs text-brand-200 focus:outline-none" />
                                </div>
                            )}

                            {step.action_type === 'HEAT' && (
                                <div className="mt-4 pl-11 flex gap-3 flex-wrap text-rose-300">
                                    <div className="flex items-center gap-2 text-xs font-semibold">
                                        🌡 Temp: <input type="number" required placeholder="°C/°F" value={step.temperature} onChange={e => updateStep(idx, 'temperature', e.target.value)} className="w-20 px-2 py-1 bg-surface-900/50 rounded border border-rose-500/20 focus:outline-none" />
                                    </div>
                                    <div className="flex items-center gap-2 text-xs font-semibold">
                                        ⏱ Seconds: <input type="number" required placeholder="Secs" value={step.duration_seconds} onChange={e => updateStep(idx, 'duration_seconds', e.target.value)} className="w-24 px-2 py-1 bg-surface-900/50 rounded border border-rose-500/20 focus:outline-none" />
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <button type="submit" disabled={loading} className="w-full py-4 text-center rounded-xl gradient-brand text-white font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(33,150,243,0.3)] hover:shadow-[0_0_30px_rgba(33,150,243,0.5)] transition disabled:opacity-50">
                {loading ? 'Committing Layout...' : 'Compile & Save Formula'}
            </button>
        </form>
    );
}

export default function Recipes() {
    const [recipes, setRecipes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewRecipeId, setViewRecipeId] = useState(null);
    const [mode, setMode] = useState('LIST'); // LIST, ADD

    const fetchRecipes = () => {
        setLoading(true);
        getRecipes()
            .then(res => setRecipes(res.data))
            .catch(() => setRecipes([]))
            .finally(() => setLoading(false));
    };

    useEffect(fetchRecipes, []);

    if (viewRecipeId) {
        return <RecipeDetails recipeId={viewRecipeId} onBack={() => setViewRecipeId(null)} />;
    }

    if (mode === 'ADD') {
        return (
            <div className="space-y-6">
                <button onClick={() => setMode('LIST')} className="text-sm font-semibold text-brand-400 hover:text-brand-300">
                    ← Back to recipes
                </button>
                <RecipeForm onSave={() => { fetchRecipes(); setMode('LIST'); }} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-surface-800/40 p-6 rounded-2xl border border-surface-700/50">
                <div>
                    <h2 className="text-2xl font-bold text-white uppercase tracking-widest">Macro Formulas</h2>
                    <p className="text-surface-200/60 mt-1">Abstract definitions defining discrete Step-By-Step algorithms logically.</p>
                </div>
                <button onClick={() => setMode('ADD')} className="gradient-brand text-white font-bold py-2.5 px-6 rounded-xl hover:shadow-glow transition shadow-lg">
                    Build New Logic
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-12 flex justify-center"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>
                ) : recipes.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-surface-200/50">No blueprints located. Render your first abstraction sequentially today.</div>
                ) : (
                    recipes.map(r => (
                        <div key={r.id} className="glass-card hover:bg-surface-800/80 transition group border-t-2 border-t-brand-500/50 flex flex-col">
                            <h3 className="text-lg font-bold text-white">{r.name}</h3>
                            <p className="text-sm text-surface-200/70 mt-2 line-clamp-2 h-10">{r.description || 'No specific description mapped.'}</p>
                            <div className="mt-6 flex justify-between items-end flex-1">
                                <span className="text-xs font-mono font-bold text-surface-400 bg-surface-900 py-1 px-3 rounded-md border border-surface-700">QTY Map: {r.base_quantity}</span>
                                <button onClick={() => setViewRecipeId(r.id)} className="text-sm font-semibold text-brand-300 bg-brand-500/10 px-4 py-1.5 rounded-lg group-hover:bg-brand-500 group-hover:text-white transition cursor-pointer">
                                    Expand
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
