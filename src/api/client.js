import axios from 'axios';

import { attachRetryInterceptor } from './retryInterceptor.js';

/**
 * The single Axios instance every API call in the application goes through.
 *
 * `baseURL` defaults to `/api`, which the Vite dev server proxies to the local
 * mock API; set VITE_API_BASE_URL to talk to another origin. The timeout caps a
 * single request so a stalled connection fails instead of hanging.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

attachRetryInterceptor(apiClient);
