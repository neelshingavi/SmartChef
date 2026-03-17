import { useState, useEffect } from 'react';
import { getRecipes, startBatch, getCurrentStep, executeStep, getBatchProgress } from '../services/api';

export default function BatchSimulator() {
    const [recipes, setRecipes] = useState([]);
    const [phase, setPhase] = useState('SETUP'); // SETUP, COOKING, COMPLETED
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Setup Phase State
    const [form, setForm] = useState({ recipe_id: '', target_quantity: '' });

    // Batch Context
    const [batchId, setBatchId] = useState(null);

    // Cooking Phase State
    const [stepData, setStepData] = useState(null);
    const [batchProgress, setBatchProgress] = useState(null);
    const [actionTaken, setActionTaken] = useState('');
    const [actualQuantity, setActualQuantity] = useState('');
    const [stepEvaluation, setStepEvaluation] = useState(null); // Feedback post-step execution

    useEffect(() => {
        getRecipes().then(res => setRecipes(res.data)).catch(console.error);
    }, []);

    const fetchContext = async (bId) => {
        try {
            const progress = await getBatchProgress(bId);
            setBatchProgress(progress.data);

            const current = await getCurrentStep(bId);
            setStepData(current.data);
            setActionTaken('');
            setActualQuantity('');

            if (current.data.status === 'COMPLETED') {
                setPhase('COMPLETED');
            }
        } catch (err) {
            setError('Failed to fetch step context.');
        }
    };

    // 1. Start Batch
    const handleStartBatch = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const data = {
                recipe_id: parseInt(form.recipe_id),
                target_quantity: parseFloat(form.target_quantity)
            };
            const res = await startBatch(data);
            setBatchId(res.data.batch_id);
            setPhase('COOKING');
            await fetchContext(res.data.batch_id);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to start batch');
        } finally {
            setLoading(false);
        }
    };

    // 2. Execute Cooking Step
    const handleExecuteStep = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setStepEvaluation(null);

        try {
            const payload = {
                step_number: stepData.step_number,
                action_taken: actionTaken
            };

            if (stepData.action_type === 'ADD_INGREDIENT') {
                if (!actualQuantity) {
                    setError('Quantity measured is required for this step.');
                    setLoading(false);
                    return;
                }
                payload.ingredient_id = stepData.ingredient_required.id;
                payload.actual_quantity = parseFloat(actualQuantity);
            }

            const res = await executeStep(batchId, payload);

            // Set temporary feedback evaluation
            setStepEvaluation(res.data);

            // Fetch Next Context immediately
            await fetchContext(batchId);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to execute step');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in">
            <header>
                <h2 className="text-2xl font-bold text-white">Batch Workflow Engine</h2>
                <p className="text-sm text-surface-200/60 mt-1">Guided, step-by-step production tracking</p>
            </header>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm font-medium">
                    {error}
                </div>
            )}

            {/* PHASE 1: SETUP */}
            {phase === 'SETUP' && (
                <div className="glass-card max-w-xl">
                    <form onSubmit={handleStartBatch} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-surface-200 mb-1">Select Recipe</label>
                            <select
                                className="w-full bg-surface-900/50 border border-surface-700/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500 transition-colors"
                                value={form.recipe_id}
                                onChange={e => setForm({ ...form, recipe_id: e.target.value })}
                                required
                            >
                                <option value="">-- Choose a Recipe --</option>
                                {recipes.map(r => (
                                    <option key={r.id} value={r.id}>{r.name} (Base: {parseInt(r.base_quantity)})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-surface-200 mb-1">Target Quantity</label>
                            <input
                                type="number"
                                className="w-full bg-surface-900/50 border border-surface-700/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500 transition-colors"
                                value={form.target_quantity}
                                onChange={e => setForm({ ...form, target_quantity: e.target.value })}
                                placeholder="e.g. 50"
                                required
                                min="1"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full gradient-brand text-white font-semibold py-2.5 rounded-lg hover:shadow-glow transition-all"
                        >
                            {loading ? 'Initializing...' : 'Initialize Isolated Batch Execution Engine'}
                        </button>
                    </form>
                </div>
            )}

            {/* PHASE 2: COOKING SEQUENCE */}
            {phase === 'COOKING' && stepData && batchProgress && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Execution Engine */}
                    <div className="lg:col-span-2 space-y-6">

                        {/* Step Evaluation Banner (Flashes conditionally on execution) */}
                        {stepEvaluation && stepEvaluation.guidance && (
                            <div className={`p-4 rounded-lg flex gap-3 border animate-in
                                ${stepEvaluation.execution_status === 'ERROR' ? 'bg-red-500/10 border-red-500/20 text-red-300' :
                                    stepEvaluation.execution_status === 'WARNING' ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' :
                                        'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'}`}>
                                <span className="text-xl">💡</span>
                                <div>
                                    <h4 className="text-sm font-semibold uppercase tracking-wider opacity-80 mb-0.5">Engine Feedback Logged</h4>
                                    <p className="text-sm font-medium">{stepEvaluation.guidance.message}</p>
                                </div>
                            </div>
                        )}

                        <div className="glass-card border-l-4 border-l-brand-400">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <span className="text-xs font-bold tracking-wider text-brand-400 uppercase">Step {stepData.step_number}</span>
                                    <h3 className="text-xl font-bold text-white mt-1">{stepData.instruction}</h3>
                                </div>
                                <span className="px-3 py-1 bg-surface-700/50 border border-surface-600 rounded-full text-xs font-semibold text-surface-100 uppercase tracking-wide">
                                    {stepData.action_type}
                                </span>
                            </div>

                            <form onSubmit={handleExecuteStep} className="mt-8 pt-6 border-t border-surface-700/40 space-y-5">

                                {/* Dynamic Constraints Logic based on Server Configuration */}
                                {stepData.action_type === 'ADD_INGREDIENT' && stepData.ingredient_required && (
                                    <div className="p-4 rounded-xl bg-brand-500/5 border border-brand-500/20 flex gap-6 items-center">
                                        <div className="flex-1">
                                            <span className="block text-xs text-surface-200/60 uppercase tracking-wider mb-1">Target</span>
                                            <div className="text-lg font-bold text-white">
                                                {stepData.ingredient_required.name}
                                                <span className="text-brand-300 ml-2">
                                                    {parseFloat(stepData.ingredient_required.expected_quantity).toFixed(2)} {stepData.ingredient_required.unit}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="w-48">
                                            <label className="block text-xs font-medium text-surface-200/60 mb-1">Amount added</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    required
                                                    className="w-full bg-surface-900/50 border border-surface-700/50 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-brand-500 transition-colors"
                                                    value={actualQuantity}
                                                    onChange={e => setActualQuantity(e.target.value)}
                                                    placeholder="0.00"
                                                />
                                                <span className="text-surface-200">{stepData.ingredient_required.unit}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-surface-200 mb-1">Step Execution Notes</label>
                                    <textarea
                                        className="w-full bg-surface-900/50 border border-surface-700/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500 transition-colors resize-none"
                                        value={actionTaken}
                                        onChange={e => setActionTaken(e.target.value)}
                                        placeholder="Add notes about texture, visual cues, or process deviations..."
                                        rows="2"
                                        required
                                    />
                                </div>

                                <div className="flex justify-end pt-2">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="gradient-brand text-white font-semibold px-8 py-3 rounded-xl shadow-lg hover:shadow-brand-500/25 transition-all w-full md:w-auto"
                                    >
                                        {loading ? 'Validating...' : 'Log Execution & Proceed Next Step →'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    {/* Sequential Progress Sidebar */}
                    <div className="glass-card">
                        <h3 className="text-sm font-bold text-surface-200 uppercase tracking-widest mb-6 border-b border-surface-700/50 pb-3">Execution Sequence</h3>

                        <div className="space-y-4">
                            {/* Completed Items Loop */}
                            {batchProgress.completed_steps && batchProgress.completed_steps.map(s => (
                                <div key={s.id} className="relative pl-6 pb-2 border-l border-emerald-500/30">
                                    <div className="absolute w-3 h-3 bg-emerald-400 rounded-full -left-[1.5px] top-1"></div>
                                    <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">Step {s.step_number} Completed</p>
                                    <p className="text-sm font-medium text-surface-200/80 mt-0.5">{s.instruction}</p>

                                    {s.status && s.status !== 'OK' && (
                                        <div className="mt-2 text-xs font-medium px-2 py-1 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 inline-block pointer-events-none">
                                            {s.status === 'ERROR' ? 'Critical Deviation' : 'Warning'} Logged
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Current Action Item */}
                            <div className="relative pl-6 pb-2 border-l border-brand-500/50 shadow-brand-500/10">
                                <span className="absolute w-4 h-4 rounded-full -left-[7.5px] top-0 bg-brand-500 ring-4 ring-brand-500/20 shadow-glow animate-pulse"></span>
                                <p className="text-xs font-bold text-brand-400 uppercase tracking-wide mb-1">Current Action: Step {stepData.step_number}</p>
                                <p className="text-sm font-medium text-white">{stepData.instruction}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* PHASE 3: COMPLETED */}
            {phase === 'COMPLETED' && (
                <div className="glass-card text-center py-16 animate-in">
                    <div className="w-24 h-24 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-2">Sequence Mastered</h2>
                    <p className="text-surface-200/70 mb-8 max-w-md mx-auto">This batch has concluded its production lifecycle. All step constraints were recorded cleanly.</p>
                    <button
                        onClick={() => { setPhase('SETUP'); setBatchId(null); setBatchProgress(null); setStepData(null); }}
                        className="bg-surface-800 text-white font-semibold px-8 py-3 rounded-xl hover:bg-surface-700 transition-colors border border-surface-600 focus:ring-2 focus:ring-surface-400 outline-none"
                    >
                        Initialize Next Batch Cycle
                    </button>
                </div>
            )}
        </div>
    );
}
