// src/api.js
import axios from 'axios';

// Dynamically uses the .env variable, fallback to localhost for safety

const BASE_URL = import.meta.env.VITE_API_URL || '';
const FLASK_ROUTE_PREFIXES = [
    '/api',
];

function isFlaskRoute(url = '') {
    if (!url) return false;

    const path = url.startsWith('http')
        ? new URL(url).pathname
        : url;

    return FLASK_ROUTE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function getStoredUserId() {
    try {
        const rawUser = localStorage.getItem('mindsaarthi_user');
        if (!rawUser) return '';
        const user = JSON.parse(rawUser);
        return user?.id || '';
    } catch {
        return '';
    }
}

const api = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' }
});

// Convex endpoints expect the session token. Flask endpoints do not.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('mindsaarthi_token');
    const isFlask = isFlaskRoute(config.url);

    if (isFlask) {
        config.baseURL = '';
        const userId = getStoredUserId();
        if (userId) {
            config.headers['X-User-Id'] = userId;
        }
    } else if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (isFlask && config.headers.Authorization) {
        delete config.headers.Authorization;
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;
