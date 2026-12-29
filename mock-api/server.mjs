/**
 * Local mock API for the item contract in `src/api/contract.js`.
 *
 * A development and verification stand-in: it implements the item routes with
 * Node built-ins only and validates request bodies with the same schema the
 * forms use, so the rules and messages live in exactly one place. Production
 * source never imports this file.
 *
 * Environment knobs, read once at start:
 *   PORT                  port to bind on 127.0.0.1 (default 4010)
 *   MOCK_FAIL_FIRST_N     answer the first N requests per `METHOD /path` with
 *                         MOCK_FAIL_STATUS, leaving the store untouched
 *   MOCK_FAIL_STATUS      status for those simulated failures (default 503)
 *   MOCK_MALFORMED_FIRST_N  answer the first N successful `GET /api/items`
 *                         requests with one item whose `name` is an object
 */
import { createServer } from 'node:http';
import {
  API_BASE_PATH,
  ITEM_FIELDS,
  ITEM_METHODS,
  validateItem,
} from '../src/api/contract.js';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 4010;
const ITEMS_PATH = `${API_BASE_PATH}/items`;
const MAX_BODY_BYTES = 1024 * 1024;
const ALLOWED_ORIGIN = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/;
const ALLOWED_METHODS = [...Object.values(ITEM_METHODS), 'OPTIONS'].join(',');
const TRANSIENT_FAILURE_MESSAGE = 'Simulated transient failure.';

function readNonNegativeInteger(raw, fallback) {
  if (typeof raw !== 'string' || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function readErrorStatus(raw, fallback) {
  if (typeof raw !== 'string' || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 400 && parsed <= 599 ? parsed : fallback;
}

const requestedPort = Number(process.env.PORT ?? DEFAULT_PORT);
const PORT =
  Number.isInteger(requestedPort) && requestedPort >= 0 && requestedPort <= 65535
    ? requestedPort
    : DEFAULT_PORT;
const FAIL_FIRST_N = readNonNegativeInteger(process.env.MOCK_FAIL_FIRST_N, 0);
const FAIL_STATUS = readErrorStatus(process.env.MOCK_FAIL_STATUS, 503);
const MALFORMED_FIRST_N = readNonNegativeInteger(process.env.MOCK_MALFORMED_FIRST_N, 0);

const items = new Map([
  ['1', { id: '1', name: 'Widget', sku: 'WID-001', quantity: 4 }],
  ['2', { id: '2', name: 'Gadget', sku: 'GAD-002', quantity: 1 }],
]);
let nextId = 3;

let listRequestCount = 0;
/** Requests seen so far per `${method} ${pathname}`, for MOCK_FAIL_FIRST_N. */
const requestCounts = new Map();

function applyCorsHeaders(request, response) {
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  const origin = request.headers.origin;
  if (typeof origin === 'string' && ALLOWED_ORIGIN.test(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
  }
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  response.end(body);
}

function sendNoContent(response) {
  response.writeHead(204);
  response.end();
}

/**
 * Read a request body up to MAX_BODY_BYTES. An oversized body keeps the
 * connection readable while its bytes are discarded, so the client still
 * receives the 413 instead of a reset socket.
 */
function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    request.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      resolve({ tooLarge, text: tooLarge ? '' : Buffer.concat(chunks).toString('utf8') });
    });
    request.on('error', reject);
  });
}

async function readJsonBody(request) {
  const { tooLarge, text } = await readBody(request);
  if (tooLarge) return { ok: false, status: 413, payload: { message: 'Request body is too large.' } };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, payload: { message: 'Invalid JSON body.' } };
  }
}

/** Only the item contract's own fields, so a client cannot set an item's id. */
function pickItemFields(body) {
  const source = body !== null && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const values = {};
  for (const field of ITEM_FIELDS) values[field] = source[field];
  return values;
}

/** Validated values in the stored shape: trimmed text and a numeric quantity. */
function normalizeItemValues(values) {
  return {
    name: values.name.trim(),
    sku: values.sku.trim(),
    quantity: Number(values.quantity),
  };
}

function matchItemId(pathname) {
  const prefix = `${ITEMS_PATH}/`;
  if (!pathname.startsWith(prefix)) return null;
  const raw = pathname.slice(prefix.length);
  if (raw === '' || raw.includes('/')) return null;
  try {
    const id = decodeURIComponent(raw);
    return id === '' ? null : id;
  } catch {
    return null;
  }
}

function shouldSimulateFailure(method, pathname) {
  if (FAIL_FIRST_N === 0) return false;
  const key = `${method} ${pathname}`;
  const seen = requestCounts.get(key) ?? 0;
  requestCounts.set(key, seen + 1);
  return seen < FAIL_FIRST_N;
}

function listItems(response) {
  listRequestCount += 1;
  if (listRequestCount <= MALFORMED_FIRST_N) {
    // `name` is deliberately an object: rendering it as a string throws during
    // render, which is how the error boundary is provoked on demand.
    sendJson(response, 200, {
      items: [{ id: 'malformed-1', name: { unexpected: true }, sku: 'BAD-000', quantity: 1 }],
    });
    return;
  }
  sendJson(response, 200, { items: Array.from(items.values()) });
}

async function createItem(request, response) {
  const body = await readJsonBody(request);
  if (!body.ok) {
    sendJson(response, body.status, body.payload);
    return;
  }
  const values = pickItemFields(body.value);
  const { valid, errors } = validateItem(values);
  if (!valid) {
    sendJson(response, 400, { message: 'Validation failed.', errors });
    return;
  }
  const id = String(nextId);
  nextId += 1;
  const item = { id, ...normalizeItemValues(values) };
  items.set(id, item);
  sendJson(response, 201, { item });
}

async function updateItem(request, response, id) {
  if (!items.has(id)) {
    request.resume();
    sendJson(response, 404, { message: 'Item not found.' });
    return;
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    sendJson(response, body.status, body.payload);
    return;
  }
  const values = pickItemFields(body.value);
  const { valid, errors } = validateItem(values);
  if (!valid) {
    sendJson(response, 400, { message: 'Validation failed.', errors });
    return;
  }
  const item = { id, ...normalizeItemValues(values) };
  items.set(id, item);
  sendJson(response, 200, { item });
}

function deleteItem(request, response, id) {
  request.resume();
  if (!items.has(id)) {
    sendJson(response, 404, { message: 'Item not found.' });
    return;
  }
  items.delete(id);
  sendNoContent(response);
}

async function handleRequest(request, response) {
  const method = (request.method ?? 'GET').toUpperCase();
  const pathname = new URL(request.url ?? '/', `http://${HOST}:${PORT}`).pathname;

  applyCorsHeaders(request, response);

  // Preflight answers before the failure knob so a simulated failure never
  // blocks a browser's CORS check.
  if (method === 'OPTIONS') {
    request.resume();
    sendNoContent(response);
    return;
  }

  if (shouldSimulateFailure(method, pathname)) {
    request.resume();
    sendJson(response, FAIL_STATUS, { message: TRANSIENT_FAILURE_MESSAGE });
    return;
  }

  if (pathname === ITEMS_PATH && method === ITEM_METHODS.list) {
    listItems(response);
    return;
  }
  if (pathname === ITEMS_PATH && method === ITEM_METHODS.create) {
    await createItem(request, response);
    return;
  }

  const itemId = matchItemId(pathname);
  if (itemId !== null && method === ITEM_METHODS.update) {
    await updateItem(request, response, itemId);
    return;
  }
  if (itemId !== null && method === ITEM_METHODS.remove) {
    deleteItem(request, response, itemId);
    return;
  }

  request.resume();
  sendJson(response, 404, { message: 'Not found.' });
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error('Mock API request failed:', error);
    if (!response.headersSent) {
      sendJson(response, 500, { message: 'Something went wrong. Please try again.' });
    } else {
      response.end();
    }
  });
});

server.on('error', (error) => {
  console.error('Mock API server error:', error.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const address = server.address();
  const boundPort = typeof address === 'object' && address !== null ? address.port : PORT;
  console.log(`Mock API listening on http://${HOST}:${boundPort}${API_BASE_PATH}/items`);
});
