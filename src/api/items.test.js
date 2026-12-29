import { describe, expect, it, vi } from 'vitest';
import { apiClient } from './client.js';
import { API_BASE_PATH, ITEM_METHODS } from './contract.js';
import { createItem, deleteItem, listItems, updateItem } from './items.js';

const ITEM = { id: '7', name: 'Widget', sku: 'WID-001', quantity: 4 };
const VALUES = { name: 'Widget', sku: 'WID-001', quantity: '4' };

describe('item API surface', () => {
  it('reads the collection with GET /items and returns the items array', async () => {
    const request = vi.spyOn(apiClient, 'request').mockResolvedValue({ data: { items: [ITEM] } });

    await expect(listItems()).resolves.toEqual([ITEM]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ method: ITEM_METHODS.list, url: '/items' });
  });

  it('creates with POST /items, sends the values and returns the stored item', async () => {
    const request = vi
      .spyOn(apiClient, 'request')
      .mockResolvedValue({ status: 201, data: { item: ITEM } });

    await expect(createItem(VALUES)).resolves.toEqual(ITEM);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({
      method: ITEM_METHODS.create,
      url: '/items',
      data: VALUES,
    });
  });

  it('updates with PUT /items/:id, sends the values and returns the stored item', async () => {
    const request = vi
      .spyOn(apiClient, 'request')
      .mockResolvedValue({ status: 200, data: { item: ITEM } });

    await expect(updateItem('7', VALUES)).resolves.toEqual(ITEM);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({
      method: ITEM_METHODS.update,
      url: '/items/7',
      data: VALUES,
    });
  });

  it('deletes with DELETE /items/:id and resolves without a value', async () => {
    const request = vi
      .spyOn(apiClient, 'request')
      .mockResolvedValue({ status: 204, data: '' });

    await expect(deleteItem('7')).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ method: ITEM_METHODS.remove, url: '/items/7' });
  });

  it.each([
    ['listItems', () => listItems()],
    ['createItem', () => createItem(VALUES)],
    ['updateItem', () => updateItem('7', VALUES)],
    ['deleteItem', () => deleteItem('7')],
  ])('lets a %s failure reach the caller untouched', async (name, call) => {
    const failure = new Error(`${name} failed`);
    const request = vi.spyOn(apiClient, 'request').mockRejectedValue(failure);

    await expect(call()).rejects.toBe(failure);
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('client base path', () => {
  it('sends every request under the contract base path', () => {
    expect(API_BASE_PATH).toBe('/api');
    expect(apiClient.defaults.baseURL).toBe(API_BASE_PATH);
  });

  it('replaces the whole base path when VITE_API_BASE_URL is set', async () => {
    try {
      vi.stubEnv('VITE_API_BASE_URL', 'http://127.0.0.1:4010/api');
      vi.resetModules();

      const { apiClient: overridden } = await import('./client.js');

      expect(overridden.defaults.baseURL).toBe('http://127.0.0.1:4010/api');
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

