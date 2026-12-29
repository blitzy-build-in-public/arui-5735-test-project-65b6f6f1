import { CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  API_BASE_PATH,
  ITEM_ENDPOINTS,
  ITEM_METHODS,
  MAX_ERROR_MESSAGE_LENGTH,
  normalizeApiFieldErrors,
  toErrorMessage,
  validateField,
  validateItem,
} from './contract.js';

const VALID_VALUES = { name: 'Widget', sku: 'WID-001', quantity: '4' };

const ITEM_FIELD_MESSAGES = {
  name: 'Name is required.',
  sku: 'SKU is required.',
  quantity: 'Quantity is required.',
};

describe('contract constants', () => {
  it('exposes the /api base path every request is sent under', () => {
    expect(API_BASE_PATH).toBe('/api');
  });

  it('exposes the item collection endpoints relative to the base path', () => {
    expect(ITEM_ENDPOINTS.list).toBe('/items');
    expect(ITEM_ENDPOINTS.create).toBe('/items');
  });

  it.each([
    ['7', '/items/7'],
    ['a/b?c#d', '/items/a%2Fb%3Fc%23d'],
    ['../../admin', '/items/..%2F..%2Fadmin'],
  ])('addresses the item %s as a single encoded path segment', (id, path) => {
    expect(ITEM_ENDPOINTS.update(id)).toBe(path);
    expect(ITEM_ENDPOINTS.remove(id)).toBe(path);
  });

  it('declares the HTTP method of each item operation', () => {
    expect(ITEM_METHODS).toEqual({ list: 'GET', create: 'POST', update: 'PUT', remove: 'DELETE' });
  });

  it('caps the external error text shown to the user at 200 characters', () => {
    expect(MAX_ERROR_MESSAGE_LENGTH).toBe(200);
  });
});

describe('item validation', () => {
  it.each([
    ['an empty item', {}],
    ['null', null],
    ['undefined', undefined],
    ['whitespace-only fields', { name: '   ', sku: '   ', quantity: '   ' }],
  ])('rejects %s with the required message of every field', (_label, values) => {
    expect(validateItem(values)).toEqual({ valid: false, errors: ITEM_FIELD_MESSAGES });
  });

  it('reports the first failing rule of each field and nothing more', () => {
    const { valid, errors } = validateItem({ name: '', sku: '', quantity: '' });

    expect(valid).toBe(false);
    expect(errors).toEqual(ITEM_FIELD_MESSAGES);
    expect(Object.keys(errors)).toHaveLength(3);
  });

  it.each([
    { label: '2 characters', name: 'ab', message: 'Name must be at least 3 characters.' },
    {
      label: '51 characters',
      name: 'a'.repeat(51),
      message: 'Name must be 50 characters or fewer.',
    },
  ])('rejects a name of $label', ({ name, message }) => {
    expect(validateItem({ ...VALID_VALUES, name })).toEqual({
      valid: false,
      errors: { name: message },
    });
  });

  it.each([
    ['3 characters', 'abc'],
    ['exactly 50 characters', 'a'.repeat(50)],
    ['3 characters padded with spaces', '  abc  '],
  ])('accepts a name of %s', (_label, name) => {
    expect(validateItem({ ...VALID_VALUES, name })).toEqual({ valid: true, errors: {} });
  });

  it.each([
    { label: 'ab, too short', sku: 'ab' },
    { label: 'wid-001, lowercase', sku: 'wid-001' },
    { label: 'WID_001, an underscore', sku: 'WID_001' },
    { label: '13 characters', sku: 'A'.repeat(13) },
  ])('rejects a SKU of $label with the pattern message', ({ sku }) => {
    expect(validateItem({ ...VALID_VALUES, sku })).toEqual({
      valid: false,
      errors: { sku: 'SKU must be 3-12 characters using A-Z, 0-9 and hyphens.' },
    });
  });

  it('accepts the SKU WID-001', () => {
    expect(validateItem({ ...VALID_VALUES, sku: 'WID-001' })).toEqual({ valid: true, errors: {} });
  });

  it.each(['1.5', '0.5', '-2', '0', 'abc'])(
    'rejects the quantity %s with the whole-number message',
    (quantity) => {
      expect(validateItem({ ...VALID_VALUES, quantity })).toEqual({
        valid: false,
        errors: { quantity: 'Quantity must be a whole number of at least 1.' },
      });
    },
  );

  it.each([
    ['a numeric string quantity', '1'],
    ['a number quantity', 2],
  ])('accepts %s', (_label, quantity) => {
    expect(validateItem({ ...VALID_VALUES, quantity })).toEqual({ valid: true, errors: {} });
  });

  it('returns only the fields that fail', () => {
    expect(validateItem({ name: 'Widget', sku: 'WID-001' })).toEqual({
      valid: false,
      errors: { quantity: 'Quantity is required.' },
    });
  });

  it.each(['unknown', 'toString', 'constructor'])(
    'returns null for the field %s, which the schema does not define',
    (field) => {
      expect(validateField(field, 'ab')).toBeNull();
    },
  );

  it('returns the schema message of a known failing field', () => {
    expect(validateField('name', 'ab')).toBe('Name must be at least 3 characters.');
  });
});

describe('normalizeApiFieldErrors', () => {
  it('keeps the message of every item field a validation response carries', () => {
    const error = {
      response: {
        status: 422,
        data: { message: 'Validation failed.', errors: { ...ITEM_FIELD_MESSAGES } },
      },
    };

    expect(normalizeApiFieldErrors(error)).toEqual(ITEM_FIELD_MESSAGES);
  });

  it('drops messages for fields outside the item entity', () => {
    const error = {
      response: {
        data: {
          errors: {
            name: 'Name is required.',
            id: '7 is not a valid id.',
            roles: 'Roles must be a list.',
          },
        },
      },
    };

    expect(normalizeApiFieldErrors(error)).toEqual({ name: 'Name is required.' });
  });

  it.each([
    ['a number', 42],
    ['null', null],
    ['an array', ['Name is required.']],
    ['an object', { message: 'Name is required.' }],
    ['a blank string', '   '],
  ])('drops a field message that is %s', (_label, value) => {
    const error = { response: { data: { errors: { name: value } } } };

    expect(normalizeApiFieldErrors(error)).toEqual({});
  });

  it('collapses a field message to a single trimmed line', () => {
    const error = {
      response: { data: { errors: { sku: '  SKU\tis\n\n already   in use.  ' } } },
    };

    expect(normalizeApiFieldErrors(error)).toEqual({ sku: 'SKU is already in use.' });
  });

  it('bounds a long field message to 200 characters', () => {
    const error = { response: { data: { errors: { quantity: 'x'.repeat(400) } } } };
    const { quantity } = normalizeApiFieldErrors(error);

    expect(quantity).toHaveLength(200);
    expect(quantity).toBe(`${'x'.repeat(199)}…`);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an error without a response', {}],
    ['a response without data', { response: {} }],
    ['a null data payload', { response: { data: null } }],
    ['an array of errors', { response: { data: { errors: ['Name is required.'] } } }],
    ['a string of errors', { response: { data: { errors: 'Name is required.' } } }],
    ['null errors', { response: { data: { errors: null } } }],
  ])('returns no field errors for %s', (_label, error) => {
    expect(normalizeApiFieldErrors(error)).toEqual({});
  });
});

describe('toErrorMessage', () => {
  it('returns the message the server sent', () => {
    const error = { response: { status: 400, data: { message: 'Validation failed.' } } };

    expect(toErrorMessage(error)).toBe('Validation failed.');
  });

  it('collapses a server message to a single trimmed line', () => {
    const error = { response: { data: { message: 'boom\n\t at stack\n at line 2  ' } } };

    expect(toErrorMessage(error)).toBe('boom at stack at line 2');
  });

  it('bounds a long server message to 200 characters', () => {
    const error = { response: { data: { message: 'm'.repeat(500) } } };
    const message = toErrorMessage(error);

    expect(message).toHaveLength(200);
    expect(message).toBe(`${'m'.repeat(199)}…`);
  });

  it('leaves a server message of exactly 200 characters unchanged', () => {
    const serverMessage = 'm'.repeat(200);
    const error = { response: { data: { message: serverMessage } } };

    expect(toErrorMessage(error)).toBe(serverMessage);
  });

  it.each([
    ['a blank string', '   '],
    ['a number', 500],
    ['null', null],
  ])('falls through when the server message is %s', (_label, message) => {
    const error = { response: { status: 500, data: { message } } };

    expect(toErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });

  it.each([
    ['the ECONNABORTED code', { code: 'ECONNABORTED' }],
    ['the ETIMEDOUT code', { code: 'ETIMEDOUT' }],
    ['a timeout message', { message: 'timeout of 10000ms exceeded' }],
  ])('reports a timeout for an error carrying %s', (_label, error) => {
    expect(toErrorMessage(error)).toBe('The request timed out. Please try again.');
  });

  it.each([
    ['an Axios CanceledError', new CanceledError()],
    ['a __CANCEL__ flag', { __CANCEL__: true }],
    ['the ERR_CANCELED code', { code: 'ERR_CANCELED' }],
  ])('reports a cancellation for %s', (_label, error) => {
    expect(toErrorMessage(error)).toBe('The request was cancelled.');
  });

  it.each([
    ['a network error', new Error('Network Error')],
    ['an empty error object', {}],
    ['null', null],
    ['undefined', undefined],
  ])('reports a connection failure for %s', (_label, error) => {
    expect(toErrorMessage(error)).toBe(
      'Could not reach the server. Check your connection and try again.',
    );
  });

  it.each([
    ['an empty data object', { response: { status: 500, data: {} } }],
    ['a plain-text body', { response: { status: 404, data: 'Not found' } }],
  ])('falls back for a response with no usable message (%s)', (_label, error) => {
    expect(toErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });
});
