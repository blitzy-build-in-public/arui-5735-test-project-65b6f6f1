/**
 * Item API contract: the base path, the item endpoints and their HTTP methods,
 * the item field set, and the single validation schema every form and the mock
 * API share.
 *
 * The module is pure ESM with no imports and no side effects, so both the
 * browser bundle and the Node mock server load it unchanged.
 */

export const API_BASE_PATH = '/api';

// The item id is external data (it comes back from the API), so it is encoded
// as a single path segment: a `/`, `?` or `#` inside it cannot add a path
// segment, query or fragment to the request target.
export const ITEM_ENDPOINTS = {
  list: '/items',
  create: '/items',
  update: (id) => `/items/${encodeURIComponent(id)}`,
  remove: (id) => `/items/${encodeURIComponent(id)}`,
};

export const ITEM_METHODS = {
  list: 'GET',
  create: 'POST',
  update: 'PUT',
  remove: 'DELETE',
};

export const ITEM_FIELDS = ['name', 'sku', 'quantity'];

export const ITEM_FIELD_LABELS = {
  name: 'Name',
  sku: 'SKU',
  quantity: 'Quantity',
};

export const EMPTY_ITEM = { name: '', sku: '', quantity: '' };

const SKU_PATTERN = /^[A-Z0-9-]{3,12}$/;

const TIMEOUT_CODES = new Set(['ECONNABORTED', 'ETIMEDOUT']);

const TIMEOUT_MESSAGE = 'The request timed out. Please try again.';
const CONNECTION_MESSAGE = 'Could not reach the server. Check your connection and try again.';
const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';
const CANCELED_MESSAGE = 'The request was cancelled.';

/**
 * Longest external error text shown to the user, in characters: a server or
 * gateway message is collapsed to one line and cut to this length before it
 * reaches a toast or an inline field slot.
 */
export const MAX_ERROR_MESSAGE_LENGTH = 200;

/** A missing, null, or whitespace-only value counts as not filled in. */
function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  return false;
}

/**
 * The whole number a quantity value stands for, or null when it is not one.
 * Accepts a number or a numeric string (forms hand over the raw input value);
 * rejects NaN, fractions, infinities, non-numeric text and values below 1.
 */
function toWholeNumber(value) {
  let numeric;
  if (typeof value === 'number') {
    numeric = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    numeric = Number(trimmed);
  } else {
    return null;
  }
  if (!Number.isFinite(numeric) || !Number.isInteger(numeric) || numeric < 1) return null;
  return numeric;
}

/**
 * Validation rules per item field, in the order they are checked: the first
 * failing rule of a field supplies that field's single error message.
 */
export const itemValidationSchema = {
  name: [
    {
      rule: 'required',
      message: 'Name is required.',
      validate: (value) => !isBlank(value),
    },
    {
      rule: 'minLength',
      message: 'Name must be at least 3 characters.',
      validate: (value) => typeof value === 'string' && value.trim().length >= 3,
    },
    {
      rule: 'maxLength',
      message: 'Name must be 50 characters or fewer.',
      validate: (value) => typeof value === 'string' && value.trim().length <= 50,
    },
  ],
  sku: [
    {
      rule: 'required',
      message: 'SKU is required.',
      validate: (value) => !isBlank(value),
    },
    {
      rule: 'pattern',
      message: 'SKU must be 3-12 characters using A-Z, 0-9 and hyphens.',
      validate: (value) => typeof value === 'string' && SKU_PATTERN.test(value.trim()),
    },
  ],
  quantity: [
    {
      rule: 'required',
      message: 'Quantity is required.',
      validate: (value) => !isBlank(value),
    },
    {
      rule: 'wholeNumber',
      message: 'Quantity must be a whole number of at least 1.',
      validate: (value) => toWholeNumber(value) !== null,
    },
  ],
};

/**
 * The first failing rule's message for one field, or null when the value is
 * valid or the field is unknown.
 */
export function validateField(field, value) {
  if (!Object.hasOwn(itemValidationSchema, field)) return null;
  const rules = itemValidationSchema[field];
  for (const { validate, message } of rules) {
    if (!validate(value)) return message;
  }
  return null;
}

/**
 * Validate a whole item: `{ valid, errors }`, where `errors` maps each failing
 * field to its single message, and `valid` is true when there are none.
 */
export function validateItem(values) {
  const source = values !== null && typeof values === 'object' ? values : {};
  const errors = {};
  for (const field of ITEM_FIELDS) {
    const message = validateField(field, source[field]);
    if (message !== null) errors[field] = message;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * External text made safe to display: one trimmed line with every run of
 * whitespace collapsed to a single space, and at most
 * `MAX_ERROR_MESSAGE_LENGTH` characters ending in an ellipsis when longer.
 * Returns null for anything that is not a non-empty string.
 */
function toDisplayText(value) {
  if (typeof value !== 'string') return null;
  const oneLine = value.replace(/\s+/g, ' ').trim();
  if (oneLine === '') return null;
  if (oneLine.length <= MAX_ERROR_MESSAGE_LENGTH) return oneLine;
  return `${oneLine.slice(0, MAX_ERROR_MESSAGE_LENGTH - 1)}…`;
}

/**
 * The field-level errors an API error response carries, limited to the item
 * fields and to non-empty string messages, each collapsed to one line of at
 * most `MAX_ERROR_MESSAGE_LENGTH` characters. Returns an empty object for any
 * other shape, including a missing or malformed error.
 */
export function normalizeApiFieldErrors(error) {
  const raw = error?.response?.data?.errors;
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const errors = {};
  for (const field of ITEM_FIELDS) {
    if (!Object.hasOwn(raw, field)) continue;
    const message = toDisplayText(raw[field]);
    if (message !== null) errors[field] = message;
  }
  return errors;
}

/** True for the error shapes Axios uses when a request times out. */
function isTimeoutError(error) {
  if (TIMEOUT_CODES.has(error?.code)) return true;
  return typeof error?.message === 'string' && /timeout/i.test(error.message);
}

/** True for the error shape Axios uses when a request is cancelled. */
function isCanceledError(error) {
  return error?.__CANCEL__ === true || error?.code === 'ERR_CANCELED';
}

/**
 * A user-facing message for a failed request. Never a stack trace and never
 * the raw error: the server's own message when it sent one, collapsed to one
 * line and capped at `MAX_ERROR_MESSAGE_LENGTH` characters, otherwise a
 * cancellation, timeout, connection or generic message chosen from the failure
 * shape.
 */
export function toErrorMessage(error) {
  const serverMessage = toDisplayText(error?.response?.data?.message);
  if (serverMessage !== null) return serverMessage;
  if (isCanceledError(error)) return CANCELED_MESSAGE;
  if (isTimeoutError(error)) return TIMEOUT_MESSAGE;
  if (!error?.response) return CONNECTION_MESSAGE;
  return FALLBACK_MESSAGE;
}
