/**
 * Item API contract: the base path, the item endpoints and their HTTP methods,
 * the item field set, and the single validation schema every form and the mock
 * API share.
 *
 * The module is pure ESM with no imports and no side effects, so both the
 * browser bundle and the Node mock server load it unchanged.
 */

export const API_BASE_PATH = '/api';

export const ITEM_ENDPOINTS = {
  list: '/items',
  create: '/items',
  update: (id) => `/items/${id}`,
  remove: (id) => `/items/${id}`,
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
 * The field-level errors an API error response carries, limited to the item
 * fields and to non-empty string messages. Returns an empty object for any
 * other shape, including a missing or malformed error.
 */
export function normalizeApiFieldErrors(error) {
  const raw = error?.response?.data?.errors;
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const errors = {};
  for (const field of ITEM_FIELDS) {
    if (!Object.hasOwn(raw, field)) continue;
    const message = raw[field];
    if (typeof message === 'string' && message.trim() !== '') errors[field] = message;
  }
  return errors;
}

/** True for the error shapes Axios uses when a request times out. */
function isTimeoutError(error) {
  if (TIMEOUT_CODES.has(error?.code)) return true;
  return typeof error?.message === 'string' && /timeout/i.test(error.message);
}

/**
 * A user-facing message for a failed request. Never a stack trace and never
 * the raw error: the server's own message when it sent a usable one, otherwise
 * a timeout, connection or generic message chosen from the failure shape.
 */
export function toErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage.trim() !== '') return serverMessage;
  if (isTimeoutError(error)) return TIMEOUT_MESSAGE;
  if (!error?.response) return CONNECTION_MESSAGE;
  return FALLBACK_MESSAGE;
}
