import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api/incidents',
});

export const getIncidents = (filters = {}) => API.get('/', { params: filters });
export const createIncident = (data) => API.post('/', data);
export const updateIncidentStatus = (id, status, resolutionNote = '') =>
  API.patch(`/${id}`, { status, resolutionNote });
export const deleteIncident = (id) => API.delete(`/${id}`);
