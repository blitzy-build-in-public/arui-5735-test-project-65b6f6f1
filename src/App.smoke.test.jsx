import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { listItems } from './api/items.js';

// Stub the transport seam whole-file: the shell's composition is what is under
// test, so the item screen's mount load must not reach Axios, its retry
// interceptor or the network.
vi.mock('./api/items.js', () => ({
  listItems: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
}));

describe('App', () => {
  it('renders the level-one Items heading', async () => {
    listItems.mockResolvedValueOnce([]);
    render(<App />);

    expect(await screen.findByText('No items yet.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Items' })).toBeInTheDocument();
    expect(listItems).toHaveBeenCalledTimes(1);
  });
});
