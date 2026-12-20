import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/incidents',
});

export const getIncidents = (params) => API.get('/', { params });
export const createIncident = (data) => API.post('/', data);
export const updateIncidentStatus = (id, status, resolutionNote = '') =>
  API.patch(`/${id}`, { status, resolutionNote });
export const deleteIncident = (id) => API.delete(`/${id}`);
