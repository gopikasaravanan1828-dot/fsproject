import axios from 'axios';

const configuredApiUrl =
  import.meta.env.VITE_API_URL || 'https://fspjbackend.onrender.com';
let normalizedApiUrl = configuredApiUrl;
while (normalizedApiUrl.endsWith('/')) {
  normalizedApiUrl = normalizedApiUrl.slice(0, -1);
}
const apiBaseUrl = normalizedApiUrl.endsWith('/api')
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('appointflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred.';
    return Promise.reject({
      ...error,
      friendlyMessage: message,
      status: error.response?.status,
    });
  }
);

export default api;
