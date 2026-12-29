import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { createItem, deleteItem, listItems, updateItem } from '../api/items.js';
import { ToastProvider } from '../toast/ToastProvider.jsx';
import { ItemManager } from './ItemManager.jsx';

vi.mock('../api/items.js', () => ({
  listItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
}));

const WIDGET = { id: '1', name: 'Widget', sku: 'WID-001', quantity: 4 };
const GADGET = { id: '2', name: 'Gadget', sku: 'GAD-002', quantity: 1 };
const SPROCKET = { id: '3', name: 'Sprocket', sku: 'SPR-003', quantity: 2 };
const NEW_VALUES = { name: 'Sprocket', sku: 'SPR-003', quantity: 2 };

const TRANSIENT_FAILURE = {
  response: { status: 500, data: { message: 'Simulated transient failure.' } },
};

function renderScreen() {
  return render(
    <ToastProvider>
      <ItemManager />
    </ToastProvider>,
  );
}

async function fillAndSubmit(user, { name, sku, quantity }, submitLabel = 'Create item') {
  await user.type(screen.getByLabelText('Name'), name);
  await user.type(screen.getByLabelText('SKU'), sku);
  await user.type(screen.getByLabelText('Quantity'), String(quantity));
  await user.click(screen.getByRole('button', { name: submitLabel }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ItemManager mutations', () => {
  it('creates an item, raises the "Item created." toast and reloads the list', async () => {
    const user = userEvent.setup();
    listItems.mockResolvedValueOnce([WIDGET]);
    createItem.mockResolvedValueOnce(SPROCKET);
    renderScreen();
    await screen.findByRole('list');

    listItems.mockResolvedValueOnce([WIDGET, SPROCKET]);
    await fillAndSubmit(user, NEW_VALUES);

    expect(createItem).toHaveBeenCalledWith(NEW_VALUES);
    expect(await screen.findByRole('status')).toHaveTextContent('Item created.');
    expect(await screen.findByText('Sprocket')).toBeInTheDocument();
    expect(listItems).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('updates the edited item, raises the "Item updated." toast and reloads the list', async () => {
    const user = userEvent.setup();
    listItems.mockResolvedValueOnce([WIDGET]);
    updateItem.mockResolvedValueOnce({ ...WIDGET, name: 'Widget Pro' });
    renderScreen();
    await screen.findByRole('list');

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const nameInput = screen.getByLabelText('Name');
    expect(nameInput).toHaveValue('Widget');
    await user.clear(nameInput);
    await user.type(nameInput, 'Widget Pro');

    listItems.mockResolvedValueOnce([{ ...WIDGET, name: 'Widget Pro' }]);
    await user.click(screen.getByRole('button', { name: 'Update item' }));

    expect(updateItem).toHaveBeenCalledWith('1', { name: 'Widget Pro', sku: 'WID-001', quantity: 4 });
    expect(await screen.findByRole('status')).toHaveTextContent('Item updated.');
    expect(await screen.findByText('Widget Pro')).toBeInTheDocument();
    expect(listItems).toHaveBeenCalledTimes(2);
    // The edit session ends, so the form returns to the create state.
    expect(screen.getByRole('button', { name: 'Create item' })).toBeInTheDocument();
  });

  it('deletes a row by its accessible name, raises the "Item deleted." toast and reloads', async () => {
    const user = userEvent.setup();
    listItems.mockResolvedValueOnce([WIDGET, GADGET]);
    deleteItem.mockResolvedValueOnce(undefined);
    renderScreen();
    await screen.findByRole('list');

    listItems.mockResolvedValueOnce([GADGET]);
    await user.click(screen.getByRole('button', { name: 'Delete Widget' }));

    expect(deleteItem).toHaveBeenCalledWith('1');
    expect(await screen.findByRole('status')).toHaveTextContent('Item deleted.');
    expect(await screen.findByText('Gadget')).toBeInTheDocument();
    expect(screen.queryByText('Widget')).not.toBeInTheDocument();
    expect(listItems).toHaveBeenCalledTimes(2);
  });

  it('raises an error toast carrying the server message when a mutation fails', async () => {
    const user = userEvent.setup();
    listItems.mockResolvedValueOnce([WIDGET]);
    createItem.mockRejectedValueOnce(TRANSIENT_FAILURE);
    renderScreen();
    await screen.findByRole('list');

    await fillAndSubmit(user, NEW_VALUES);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Simulated transient failure.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(createItem).toHaveBeenCalledTimes(1);
    expect(listItems).toHaveBeenCalledTimes(1);
  });
});

describe('ItemManager load', () => {
  it('shows the inline load failure with a Try again control and raises no toast', async () => {
    const user = userEvent.setup();
    listItems.mockRejectedValueOnce(TRANSIENT_FAILURE);
    renderScreen();

    const message = await screen.findByText("Couldn't load items.");
    expect(message).toHaveAttribute('role', 'alert');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.toast')).toHaveLength(0);

    listItems.mockResolvedValueOnce([WIDGET]);
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(screen.getByText('Widget')).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load items.")).not.toBeInTheDocument();
    expect(listItems).toHaveBeenCalledTimes(2);
  });

  it('says "No items yet." when the collection is empty', async () => {
    listItems.mockResolvedValueOnce([]);
    renderScreen();

    expect(await screen.findByText('No items yet.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});

describe('ItemManager form validation', () => {
  it('validates the form inline against the contract schema and sends no request', async () => {
    const user = userEvent.setup();
    listItems.mockResolvedValueOnce([WIDGET]);
    renderScreen();
    await screen.findByRole('list');

    await user.click(screen.getByRole('button', { name: 'Create item' }));

    const messages = await screen.findAllByRole('alert');
    expect(messages).toHaveLength(3);
    expect(messages.map((node) => node.textContent)).toEqual([
      'Name is required.',
      'SKU is required.',
      'Quantity is required.',
    ]);
    expect(createItem).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('ItemManager in the composed App', () => {
  it('catches a malformed payload at the global error boundary and offers Retry', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    listItems.mockResolvedValueOnce([
      { id: '1', name: { text: 'not renderable' }, sku: 'WID-001', quantity: 1 },
    ]);

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.queryByText(/Objects are not valid/)).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();
  });
});
