import { useCallback, useState } from 'react';
import { toErrorMessage } from '../api/contract.js';
import { createItem, deleteItem, updateItem } from '../api/items.js';
import { useToast } from '../toast/useToast.js';

/**
 * The item mutation surface: create, update and delete, each reporting its
 * outcome as a toast.
 *
 * A mutation resolves to `{ ok: true, item }`, `{ ok: true }` for a delete, or
 * `{ ok: false, error }`; it never throws, because the user already has the
 * error toast and the caller only has to decide what to do next. Exactly one
 * toast is raised per call — one catch around one request, whatever the retry
 * interceptor did underneath.
 */
export function useItemMutations() {
  const { success, error } = useToast();
  const [pendingCount, setPendingCount] = useState(0);

  const create = useCallback(
    async (values) => {
      setPendingCount((count) => count + 1);
      try {
        const item = await createItem(values);
        success('Item created.');
        return { ok: true, item };
      } catch (failure) {
        error(toErrorMessage(failure));
        return { ok: false, error: failure };
      } finally {
        setPendingCount((count) => count - 1);
      }
    },
    [success, error],
  );

  const update = useCallback(
    async (id, values) => {
      setPendingCount((count) => count + 1);
      try {
        const item = await updateItem(id, values);
        success('Item updated.');
        return { ok: true, item };
      } catch (failure) {
        error(toErrorMessage(failure));
        return { ok: false, error: failure };
      } finally {
        setPendingCount((count) => count - 1);
      }
    },
    [success, error],
  );

  const remove = useCallback(
    async (id) => {
      setPendingCount((count) => count + 1);
      try {
        await deleteItem(id);
        success('Item deleted.');
        return { ok: true };
      } catch (failure) {
        error(toErrorMessage(failure));
        return { ok: false, error: failure };
      } finally {
        setPendingCount((count) => count - 1);
      }
    },
    [success, error],
  );

  return { create, update, remove, isPending: pendingCount > 0 };
}

export default useItemMutations;
