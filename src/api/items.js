/**
 * Item resource calls over the shared Axios instance.
 *
 * The thin transport seam the mutation hooks and the list screen wrap: each
 * function sends the contract's method to the contract's endpoint and hands
 * back the payload. Failures propagate untouched, so the caller decides how to
 * report them — a mutation hook turns one into an error toast, and the retry
 * interceptor has already retried what it considers retryable.
 */
import { apiClient } from './client.js';
import { ITEM_ENDPOINTS, ITEM_METHODS } from './contract.js';

/**
 * Read the item collection and return its `items` array as the API sent it.
 *
 * The payload is handed over as it arrives: a malformed value surfaces where
 * it is rendered and the global error boundary catches it.
 */
export async function listItems() {
  const { data } = await apiClient.request({
    method: ITEM_METHODS.list,
    url: ITEM_ENDPOINTS.list,
  });
  return data.items;
}

/** Create an item and return the stored item the API answers with. */
export async function createItem(values) {
  const { data } = await apiClient.request({
    method: ITEM_METHODS.create,
    url: ITEM_ENDPOINTS.create,
    data: values,
  });
  return data.item;
}

/** Replace an item's values and return the stored item the API answers with. */
export async function updateItem(id, values) {
  const { data } = await apiClient.request({
    method: ITEM_METHODS.update,
    url: ITEM_ENDPOINTS.update(id),
    data: values,
  });
  return data.item;
}

/** Delete an item. The API answers 204 No Content, so there is nothing to return. */
export async function deleteItem(id) {
  await apiClient.request({
    method: ITEM_METHODS.remove,
    url: ITEM_ENDPOINTS.remove(id),
  });
}
