import { useCallback, useEffect, useRef, useState } from 'react';
import { EMPTY_ITEM, ITEM_FIELDS, ITEM_FIELD_LABELS } from '../api/contract.js';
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
  const editSessionRef = useRef(0);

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

  /**
   * Open an edit session for one row. Every session takes a fresh identity, so
   * an update that finishes later can tell whether the session it was submitted
   * from is still the one open: the row Edit buttons stay available while a
   * mutation is pending, and a user can start another edit during the retry
   * backoff window. Clicking Edit on the row already being edited leaves that
   * session and the input typed into it alone.
   */
  const openEditSession = useCallback(
    (item) => {
      if (editing !== null && editing.id === item.id) return;
      editSessionRef.current += 1;
      setEditing(item);
    },
    [editing],
  );

  /** Close the open edit session and retire its identity. */
  const closeEditSession = useCallback(() => {
    editSessionRef.current += 1;
    setEditing(null);
  }, []);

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
          onCancel={closeEditSession}
          onSubmit={async (values) => {
            const submittedSession = editSessionRef.current;
            const result = await update(editing.id, values);
            if (result.ok) {
              // Only the session that submitted is closed. A session opened
              // while the request was in flight — on another row, or after a
              // cancel — keeps its form and the input typed into it; the list
              // still reloads the item the update returned.
              if (editSessionRef.current === submittedSession) closeEditSession();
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
                {/* Each value carries its field's label, so a quantity is both
                    shown and announced as a quantity. The field names and their
                    labels come from the contract's field list. */}
                {ITEM_FIELDS.map((field) => (
                  <span className={`item-manager__value item-manager__${field}`} key={field}>
                    <span className="item-manager__label">{ITEM_FIELD_LABELS[field]}</span>{' '}
                    {item[field]}
                  </span>
                ))}
                <div className="item-manager__actions">
                  <button
                    type="button"
                    className="item-manager__button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEditSession(item)}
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
