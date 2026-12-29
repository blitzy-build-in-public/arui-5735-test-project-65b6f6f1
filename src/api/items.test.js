import { describe, expect, it, vi } from 'vitest';
import { apiClient } from './client.js';
import { createItem, deleteItem, listItems, updateItem } from './items.js';

const ITEM = { id: '7', name: 'Widget', sku: 'WID-001', quantity: 4 };
const VALUES = { name: 'Widget', sku: 'WID-001', quantity: '4' };

describe('item API surface', () => {
  it('reads the collection with GET /items and returns the items array', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [ITEM] } });

    await expect(listItems()).resolves.toEqual([ITEM]);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/items');
  });

  it('creates with POST /items, sends the values and returns the stored item', async () => {
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ status: 201, data: { item: ITEM } });

    await expect(createItem(VALUES)).resolves.toEqual(ITEM);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/items', VALUES);
  });

  it('updates with PUT /items/:id, sends the values and returns the stored item', async () => {
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ status: 200, data: { item: ITEM } });

    await expect(updateItem('7', VALUES)).resolves.toEqual(ITEM);
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith('/items/7', VALUES);
  });

  it('deletes with DELETE /items/:id and resolves without a value', async () => {
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue({ status: 204, data: '' });

    await expect(deleteItem('7')).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith('/items/7');
  });

  it.each([
    ['listItems', () => listItems(), 'get'],
    ['createItem', () => createItem(VALUES), 'post'],
    ['updateItem', () => updateItem('7', VALUES), 'put'],
    ['deleteItem', () => deleteItem('7'), 'delete'],
  ])('lets a %s failure reach the caller untouched', async (name, call, method) => {
    const failure = new Error(`${name} failed`);
    const spy = vi.spyOn(apiClient, method).mockRejectedValue(failure);

    await expect(call()).rejects.toBe(failure);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
