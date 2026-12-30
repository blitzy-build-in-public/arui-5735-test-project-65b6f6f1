import axios, { AxiosError, CanceledError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from './client.js';
import {
  RETRY_CONFIG,
  RETRYABLE_STATUS_CODES,
  attachRetryInterceptor,
  isRetryableError,
} from './retryInterceptor.js';

const OK_ITEM = { item: { id: '3', name: 'Widget', sku: 'WID-001', quantity: 2 } };

/** The error Axios raises for a response whose status fails validation. */
function httpError(config, status) {
  const response = {
    data: { message: `Simulated ${status} response` },
    status,
    statusText: 'Error',
    headers: {},
    config,
    request: {},
  };
  const code = status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST;
  return new AxiosError(`Request failed with status code ${status}`, code, config, null, response);
}

/**
 * A client whose adapter plays `outcomes` in order — a status code to fail
 * with, `'network'` for a request that never got a response, or `'ok'` —
 * repeating the last one once the script runs out, with the retry interceptor
 * attached. `raised` lists every error the adapter produced, so a test can
 * check the caller receives that very object.
 */
function makeClient(outcomes, options) {
  const raised = [];
  let next = 0;

  const adapter = vi.fn(async (config) => {
    const outcome = outcomes[Math.min(next, outcomes.length - 1)];
    next += 1;

    if (outcome === 'network') {
      const error = new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {});
      raised.push(error);
      throw error;
    }

    if (outcome !== 'ok') {
      const error = httpError(config, outcome);
      raised.push(error);
      throw error;
    }

    return { data: OK_ITEM, status: 200, statusText: 'OK', headers: {}, config, request: {} };
  });

  const client = axios.create({ baseURL: '/api', adapter });
  attachRetryInterceptor(client, options);

  return { client, adapter, raised };
}

/**
 * Records how a request promise settles without ever rejecting itself, so a
 * test can inspect the outcome at any point without an unhandled rejection.
 */
function track(promise) {
  const outcome = { state: 'pending', value: undefined, error: undefined };
  outcome.settled = promise.then(
    (value) => {
      outcome.state = 'resolved';
      outcome.value = value;
    },
    (error) => {
      outcome.state = 'rejected';
      outcome.error = error;
    },
  );
  return outcome;
}

/** Let the promise callbacks of the attempt just made run, without moving the clock. */
const flushMicrotasks = () => vi.advanceTimersByTimeAsync(0);

describe('retry policy', () => {
  it('allows three retries after the initial attempt, waiting 1s, 2s and 4s', () => {
    expect(RETRY_CONFIG).toEqual({ retries: 3, delaysMs: [1000, 2000, 4000] });
    expect(RETRYABLE_STATUS_CODES).toEqual([408, 429, 500, 502, 503, 504]);
  });
});

describe('isRetryableError', () => {
  it.each([408, 429, 500, 502, 503, 504])('retries a %i response', (status) => {
    expect(isRetryableError(httpError({ url: '/items' }, status))).toBe(true);
  });

  it.each([400, 401, 403, 404, 409, 422])('does not retry a %i response', (status) => {
    expect(isRetryableError(httpError({ url: '/items' }, status))).toBe(false);
  });

  it('retries a rejection that carries no response', () => {
    const error = new AxiosError('Network Error', AxiosError.ERR_NETWORK, { url: '/items' });

    expect(isRetryableError(error)).toBe(true);
  });

  it('does not retry a cancelled request, an error without a config, or a non-object', () => {
    expect(isRetryableError(new CanceledError(null, { url: '/items' }))).toBe(false);
    expect(isRetryableError({ response: { status: 503 } })).toBe(false);
    expect(isRetryableError(new Error('request failed'))).toBe(false);
    expect(isRetryableError(null)).toBe(false);
  });
});

describe('attachRetryInterceptor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('retries a transient failure and resolves with the attempt that succeeded', async () => {
    const { client, adapter } = makeClient([503, 503, 'ok']);

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(outcome.state).toBe('pending');

    await vi.advanceTimersByTimeAsync(RETRY_CONFIG.delaysMs[0] - 1);
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(outcome.state).toBe('pending');

    await vi.advanceTimersByTimeAsync(1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(outcome.state).toBe('pending');

    await vi.advanceTimersByTimeAsync(RETRY_CONFIG.delaysMs[1] - 1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(outcome.state).toBe('pending');

    await vi.advanceTimersByTimeAsync(1);
    expect(adapter).toHaveBeenCalledTimes(3);
    expect(outcome.state).toBe('resolved');
    expect(outcome.value.status).toBe(200);
    expect(outcome.value.data).toEqual(OK_ITEM);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('makes four attempts, waits 1s then 2s then 4s, and rejects with the original error', async () => {
    const { client, adapter, raised } = makeClient([503]);

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    expect(adapter).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(999);
    expect(adapter).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(adapter).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1999);
    expect(adapter).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(adapter).toHaveBeenCalledTimes(3);

    await vi.advanceTimersByTimeAsync(3999);
    expect(adapter).toHaveBeenCalledTimes(3);
    expect(outcome.state).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);

    expect(adapter).toHaveBeenCalledTimes(4);
    expect(outcome.state).toBe('rejected');
    expect(outcome.error).toBe(raised[3]);
    expect(outcome.error.response.status).toBe(503);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([400, 422])('does not retry a %i client error', async (status) => {
    const { client, adapter, raised } = makeClient([status]);

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    expect(outcome.state).toBe('rejected');
    expect(outcome.error).toBe(raised[0]);
    expect(adapter).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(60000);
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retries a network error until the attempts are exhausted', async () => {
    const { client, adapter, raised } = makeClient(['network']);

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(7000);

    expect(adapter).toHaveBeenCalledTimes(4);
    expect(outcome.state).toBe('rejected');
    expect(outcome.error).toBe(raised[3]);
    expect(outcome.error.response).toBeUndefined();
  });

  it('does not retry a request cancelled while it was in flight', async () => {
    const controller = new AbortController();
    const raised = [];
    const adapter = vi.fn(async (config) => {
      controller.abort();
      const error = new CanceledError(null, config);
      raised.push(error);
      throw error;
    });
    const client = axios.create({ baseURL: '/api', adapter });
    attachRetryInterceptor(client);

    const outcome = track(client.get('/items', { signal: controller.signal }));

    await flushMicrotasks();
    expect(outcome.state).toBe('rejected');
    expect(axios.isCancel(outcome.error)).toBe(true);
    expect(outcome.error).toBe(raised[0]);
    expect(adapter).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(60000);
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('attaches once, so a second call cannot multiply the attempts', async () => {
    const { client, adapter, raised } = makeClient([503]);

    expect(attachRetryInterceptor(client)).toBe(client);
    expect(client.__retryInterceptorAttached).toBe(true);
    expect(client.interceptors.response.handlers).toHaveLength(1);

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(60000);

    expect(adapter).toHaveBeenCalledTimes(4);
    expect(outcome.error).toBe(raised[3]);
  });

  it('takes the attempt count, waits and sleep from its options', async () => {
    const waits = [];
    const sleep = vi.fn(async (ms) => {
      waits.push(ms);
    });
    const { client, adapter, raised } = makeClient([503], { retries: 3, delaysMs: [10, 20], sleep });

    const outcome = track(client.get('/items'));
    await outcome.settled;

    expect(adapter).toHaveBeenCalledTimes(4);
    expect(waits).toEqual([10, 20, 20]);
    expect(outcome.error).toBe(raised[3]);
  });

  it('takes the failure classification from its options', async () => {
    const { client, adapter, raised } = makeClient([400], { isRetryable: () => true });

    const outcome = track(client.get('/items'));

    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(7000);

    expect(adapter).toHaveBeenCalledTimes(4);
    expect(outcome.error).toBe(raised[3]);
  });

  it('is attached to the shared api client', () => {
    expect(apiClient.__retryInterceptorAttached).toBe(true);
    expect(apiClient.interceptors.response.handlers).toHaveLength(1);
  });
});
