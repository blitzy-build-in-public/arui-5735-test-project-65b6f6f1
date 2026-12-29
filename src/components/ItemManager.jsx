import { useCallback, useEffect, useRef, useState } from 'react';
import { EMPTY_ITEM } from '../api/contract.js';
import { listItems } from '../api/items.js';
import { useItemMutations } from '../mutations/useItemMutations.js';
import { ItemForm } from './ItemForm.jsx';
import './ItemManager.css';

/**
 * The item screen: loads the collection, renders the create/edit form and the
 * item rows, and routes every mutation through the toast-bearing hooks.
 *
 * Reads and mutations fail differently on purpose. A failed load is not a
 * mutation, so it raises no toast: the list area says the load failed and
 * offers a Try again control that runs the loader again. A failed mutation is
 * reported by the hook that made it, as an error toast, and field-level errors
 * sent by the API land inline in the form.
 *
 * Item values are rendered as the API sent them. A malformed payload therefore
 * throws while rendering and is caught by the global error boundary, which is
 * the directed behaviour rather than an oversight.
 */
export function ItemManager() {
  const { create, update, remove, isPending } = useItemMutations();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [editing, setEditing] = useState(null);
  const loadRequestRef = useRef(0);

  /**
   * Read the collection. A response that arrives after a newer load started is
   * dropped, so a slow earlier request cannot overwrite the newer list.
   */
  const load = useCallback(async () => {
    loadRequestRef.current += 1;
    const requestId = loadRequestRef.current;
    setStatus('loading');

    let loaded;
    try {
      loaded = await listItems();
    } catch {
      if (requestId === loadRequestRef.current) setStatus('error');
      return;
    }

    if (requestId !== loadRequestRef.current) return;
    setItems(loaded);
    setStatus('ready');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = useCallback(
    async (item) => {
      const result = await remove(item.id);
      if (!result.ok) return;
      // The deleted row can no longer be edited, so drop its edit session.
      setEditing((current) => (current !== null && current.id === item.id ? null : current));
      await load();
    },
    [remove, load],
  );

  return (
    <main className="item-manager">
      <h1 className="item-manager__heading">Items</h1>

      {editing ? (
        <ItemForm
          key={editing.id}
          initialValues={editing}
          submitLabel="Update item"
          onCancel={() => setEditing(null)}
          onSubmit={async (values) => {
            const result = await update(editing.id, values);
            if (result.ok) {
              setEditing(null);
              await load();
            }
            return result;
          }}
        />
      ) : (
        <ItemForm
          key="new"
          initialValues={EMPTY_ITEM}
          submitLabel="Create item"
          onSubmit={async (values) => {
            const result = await create(values);
            if (result.ok) await load();
            return result;
          }}
        />
      )}

      {status === 'loading' && <p className="item-manager__status">Loading items…</p>}

      {status === 'error' && (
        <div className="item-manager__load-error">
          <p className="item-manager__message" role="alert">
            Couldn't load items.
          </p>
          <button type="button" className="item-manager__button" onClick={() => load()}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' &&
        (items.length === 0 ? (
          <p className="item-manager__empty">No items yet.</p>
        ) : (
          <ul className="item-manager__list">
            {items.map((item) => (
              <li className="item-manager__item" key={item.id}>
                <span className="item-manager__value item-manager__name">{item.name}</span>
                <span className="item-manager__value item-manager__sku">{item.sku}</span>
                <span className="item-manager__value item-manager__quantity">{item.quantity}</span>
                <div className="item-manager__actions">
                  <button
                    type="button"
                    className="item-manager__button"
                    onClick={() => setEditing(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="item-manager__button item-manager__button--danger"
                    aria-label={`Delete ${item.name}`}
                    disabled={isPending}
                    onClick={() => handleDelete(item)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ))}
    </main>
  );
}

export default ItemManager;
