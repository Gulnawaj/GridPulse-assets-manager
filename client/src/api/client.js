import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
export const apiConfigurationError = configuredApiUrl
  ? null
  : "The API is not configured. Set VITE_API_URL and redeploy this client.";

const api = axios.create({
  baseURL: configuredApiUrl?.replace(/\/+$/, ""),
});

api.interceptors.request.use((config) => {
  if (apiConfigurationError) return Promise.reject(new Error(apiConfigurationError));
  return config;
});
export const getAssets = (p) =>
  api.get("/assets", { params: p }).then((r) => r.data);
export const getAsset = (id) => api.get(`/assets/${id}`).then((r) => r.data);
export const getSummary = () =>
  api.get("/dashboard/summary").then((r) => r.data);
export const getPlan = (budget) =>
  api.get("/plan", { params: { budget } }).then((r) => r.data);
export const getSubstations = () => api.get("/substations").then((r) => r.data);
export const addMaintenance = (id, data) =>
  api.post(`/assets/${id}/maintenance`, data).then((r) => r.data);
export const createAsset = (data) => api.post("/assets", data).then((r) => r.data);
export const updateAsset = (id, data) => api.put(`/assets/${id}`, data).then((r) => r.data);
export default api;
