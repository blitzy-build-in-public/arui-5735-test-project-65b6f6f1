import { act, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createItem, deleteItem, updateItem } from '../api/items.js';
import { ToastProvider } from '../toast/ToastProvider.jsx';
import { useItemMutations } from './useItemMutations.js';

vi.mock('../api/items.js', () => ({
  listItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
}));

const VALUES = { name: 'Widget', sku: 'WID-001', quantity: '4' };
const ITEM = { id: '7', name: 'Widget', sku: 'WID-001', quantity: 4 };
const NETWORK_FAILURE = Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' });
const SERVER_FAILURE = { response: { status: 500, data: { message: 'Database is unavailable.' } } };

function ProviderWrapper({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}

function renderMutations() {
  return renderHook(() => useItemMutations(), { wrapper: ProviderWrapper });
}

async function run(result, invoke) {
  let outcome;
  await act(async () => {
    outcome = await invoke(result.current);
  });
  return outcome;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useItemMutations success toasts', () => {
  it('raises "Item created." when create resolves and returns the item', async () => {
    createItem.mockResolvedValue(ITEM);
    const { result } = renderMutations();

    const outcome = await run(result, (mutations) => mutations.create(VALUES));

    expect(createItem).toHaveBeenCalledWith(VALUES);
    expect(outcome).toEqual({ ok: true, item: ITEM });
    expect(screen.getByRole('status')).toHaveTextContent('Item created.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('raises "Item updated." when update resolves and returns the item', async () => {
    updateItem.mockResolvedValue(ITEM);
    const { result } = renderMutations();

    const outcome = await run(result, (mutations) => mutations.update('7', VALUES));

    expect(updateItem).toHaveBeenCalledWith('7', VALUES);
    expect(outcome).toEqual({ ok: true, item: ITEM });
    expect(screen.getByRole('status')).toHaveTextContent('Item updated.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('raises "Item deleted." when remove resolves and returns ok without an item', async () => {
    deleteItem.mockResolvedValue(undefined);
    const { result } = renderMutations();

    const outcome = await run(result, (mutations) => mutations.remove('7'));

    expect(deleteItem).toHaveBeenCalledWith('7');
    expect(outcome).toEqual({ ok: true });
    expect(screen.getByRole('status')).toHaveTextContent('Item deleted.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('useItemMutations error toasts', () => {
  it.each([
    [
      'a network error',
      NETWORK_FAILURE,
      'Could not reach the server. Check your connection and try again.',
    ],
    ['a 500 response carrying a message', SERVER_FAILURE, 'Database is unavailable.'],
  ])('raises one error toast per mutation on %s and never throws', async (_label, failure, message) => {
    createItem.mockRejectedValue(failure);
    updateItem.mockRejectedValue(failure);
    deleteItem.mockRejectedValue(failure);
    const { result } = renderMutations();

    const created = await run(result, (mutations) => mutations.create(VALUES));
    const updated = await run(result, (mutations) => mutations.update('7', VALUES));
    const removed = await run(result, (mutations) => mutations.remove('7'));

    for (const outcome of [created, updated, removed]) {
      expect(outcome.ok).toBe(false);
      expect(outcome.error).toBe(failure);
    }
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(3);
    for (const alert of alerts) {
      expect(alert).toHaveTextContent(message);
    }
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('useItemMutations state', () => {
  it('keeps the mutation callbacks stable while toasts come and go', async () => {
    createItem.mockResolvedValue(ITEM);
    const { result } = renderMutations();
    const first = {
      create: result.current.create,
      update: result.current.update,
      remove: result.current.remove,
    };

    await run(result, (mutations) => mutations.create(VALUES));

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(result.current.create).toBe(first.create);
    expect(result.current.update).toBe(first.update);
    expect(result.current.remove).toBe(first.remove);
  });

  it('is pending while a mutation is in flight and settles once it resolves', async () => {
    let settle;
    createItem.mockImplementation(
      () =>
        new Promise((resolve) => {
          settle = resolve;
        }),
    );
    const { result } = renderMutations();
    expect(result.current.isPending).toBe(false);

    let pending;
    act(() => {
      pending = result.current.create(VALUES);
    });
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      settle(ITEM);
      await pending;
    });

    expect(result.current.isPending).toBe(false);
  });

  it('stays pending until every in-flight mutation has settled', async () => {
    const resolvers = [];
    createItem.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    updateItem.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const { result } = renderMutations();

    let creating;
    let updating;
    act(() => {
      creating = result.current.create(VALUES);
      updating = result.current.update('7', VALUES);
    });
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      resolvers[0](ITEM);
      await creating;
    });
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      resolvers[1](ITEM);
      await updating;
    });
    expect(result.current.isPending).toBe(false);
  });
});
