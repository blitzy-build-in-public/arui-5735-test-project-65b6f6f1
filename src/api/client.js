import axios from 'axios';

import { API_BASE_PATH } from './contract.js';
import { attachRetryInterceptor } from './retryInterceptor.js';

/**
 * The single Axios instance every API call in the application goes through.
 *
 * `baseURL` defaults to the contract's `API_BASE_PATH` (`/api`), which the Vite
 * dev server proxies to the local mock API. VITE_API_BASE_URL replaces that
 * whole base path — the item endpoints are relative to it — so an override must
 * include it, for example `http://127.0.0.1:4010/api`. The timeout caps a
 * single request so a stalled connection fails instead of hanging.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? API_BASE_PATH,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

attachRetryInterceptor(apiClient);
