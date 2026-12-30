import axios from 'axios';

/**
 * Retry policy for API calls and the Axios response interceptor that applies it.
 *
 * The application sends every request through the single instance in
 * `./client.js`, so registering the interceptor there gives every call the same
 * behaviour without any call site opting in. This module deliberately does not
 * import that instance: it receives the client it attaches to as an argument.
 *
 * A failing request is retried up to `retries` times after the initial attempt,
 * waiting `delaysMs[n]` before retry `n` — 1000 ms, 2000 ms and 4000 ms by
 * default, so four requests in total. Only a failure a later attempt can
 * plausibly survive is retried; when the attempts run out the interceptor
 * rejects with the original error unchanged, so the caller sees exactly one
 * failure for its one action.
 */

/**
 * Attempts and waits: three retries after the initial request, with 1s, 2s and
 * 4s before retry 1, 2 and 3. The last wait repeats if `retries` is raised.
 */
export const RETRY_CONFIG = { retries: 3, delaysMs: [1000, 2000, 4000] };

/**
 * Response statuses worth another attempt: a timeout, a rate limit, and the
 * server-side errors a later attempt can still turn into a success. The
 * client-error statuses — 400, 401, 403, 404, 409 and 422 — describe the
 * request itself, so resending the same request changes nothing.
 */
export const RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504];

/**
 * Whether a failed request may be sent again.
 *
 * A rejected request with no `response` failed in transit — a network error or
 * a timeout — and no client-error status came back to judge it by, so it is
 * retried. A response carrying a status is retried only when that status is in
 * `RETRYABLE_STATUS_CODES`. A cancelled request is never retried, and neither
 * is an error that carries no config to retry with.
 *
 * @param {unknown} error the rejection an adapter or interceptor produced
 * @returns {boolean} true when another attempt is allowed
 */
export function isRetryableError(error) {
  if (error === null || typeof error !== 'object') return false;
  if (!error.config) return false;
  if (axios.isCancel(error)) return false;
  if (!error.response) return true;
  return RETRYABLE_STATUS_CODES.includes(error.response.status);
}

/**
 * Waits `ms` milliseconds before resolving. Exposed as configurable so a
 * caller can supply its own wait instead of the real timer.
 *
 * @param {number} ms the wait, in milliseconds
 * @returns {Promise<void>} resolves once the wait is over
 */
export const defaultSleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Registers the retry response interceptor on an Axios instance and returns it.
 *
 * Attaching is idempotent: the client is marked once attached, and a later call
 * returns it untouched, so a second registration cannot multiply the attempts.
 * Each retry sends the original request config again, so the retried request
 * keeps its method, URL, headers and body.
 *
 * @param {import('axios').AxiosInstance} client the instance whose failures are retried
 * @param {object} [options] overrides for the policy, each defaulting to this module's own
 * @param {number} [options.retries] retries allowed after the initial attempt
 * @param {number[]} [options.delaysMs] wait before each retry, in milliseconds
 * @param {(ms: number) => Promise<void>} [options.sleep] the wait implementation
 * @param {(error: unknown) => boolean} [options.isRetryable] failure classification
 * @returns {import('axios').AxiosInstance} the client the interceptor was attached to
 */
export function attachRetryInterceptor(client, options = {}) {
  if (client.__retryInterceptorAttached) return client;

  const {
    retries = RETRY_CONFIG.retries,
    delaysMs = RETRY_CONFIG.delaysMs,
    sleep = defaultSleep,
    isRetryable = isRetryableError,
  } = options;

  client.__retryInterceptorAttached = true;

  client.interceptors.response.use(undefined, async (error) => {
    const config = error?.config;
    if (!config) throw error;

    const attempt = config.__retryAttempt ?? 0;
    if (attempt >= retries || !isRetryable(error)) throw error;

    config.__retryAttempt = attempt + 1;
    await sleep(delaysMs[Math.min(attempt, delaysMs.length - 1)]);
    return client.request(config);
  });

  return client;
}
