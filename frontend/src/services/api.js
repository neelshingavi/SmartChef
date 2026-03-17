import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

// ── Recipes ───────────────────────────────────────────────
export const getRecipes = () => api.get('/recipes').then(r => r.data);
export const getRecipeById = (id) => api.get(`/recipes/${id}`).then(r => r.data);
export const createRecipe = (data) => api.post('/recipes', data).then(r => r.data);
export const updateRecipe = (id, data) => api.put(`/recipes/${id}`, data).then(r => r.data);
export const deleteRecipe = (id) => api.delete(`/recipes/${id}`).then(r => r.data);

// ── Batches (Workflow Engine) ─────────────────────────────
export const startBatch = (data) => api.post('/batches/start', data).then(r => r.data);
export const getCurrentStep = (id) => api.get(`/batches/${id}/current-step`).then(r => r.data);
export const executeStep = (id, data) => api.post(`/batches/${id}/execute-step`, data).then(r => r.data);
export const getBatchProgress = (id) => api.get(`/batches/${id}/progress`).then(r => r.data);
export const getDashboard = () => api.get('/batches/dashboard/stats').then(r => r.data);

export default api;
