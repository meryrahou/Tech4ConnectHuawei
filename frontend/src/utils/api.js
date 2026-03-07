import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

export const getKpis = () => api.get('/dashboard/kpis');
export const getSensors = () => api.get('/sensors');
export const getAlerts = () => api.get('/alerts');
export const predictMaintenance = (data) => api.post('/predict/maintenance', data);
export const getOptimizationPropositions = () => api.get('/optimization/propositions');
export const performOptimizationAction = (data) => api.post('/optimization/action', data);
export const getForecastKpis = () => api.get('/forecast/kpis');
export const getNetworkQuality = (data) => {
    // If specific machine telemetry is passed, POST it to evaluate that exact machine
    if (data) return api.post('/network/quality', data);
    // Otherwise GET generic grid-level quality for the Dashboard Overview
    return api.get('/network/quality');
};
export const refreshOptimizationPropositions = () => api.post('/optimization/refresh');

export default api;
