import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ItemForm, { ItemForm as NamedItemForm } from './ItemForm.jsx';

const VALID_ITEM = { name: 'Widget', sku: 'WID-001', quantity: '4' };

/** The element an input's aria-describedby points at, or null when it has none. */
function messageElementFor(label) {
  const input = screen.getByLabelText(label);
  const id = input.getAttribute('aria-describedby');
  return id ? document.getElementById(id) : null;
}

async function fillValidFields(user) {
  await user.type(screen.getByLabelText('Name'), VALID_ITEM.name);
  await user.type(screen.getByLabelText('SKU'), VALID_ITEM.sku);
  await user.type(screen.getByLabelText('Quantity'), VALID_ITEM.quantity);
}

function validSubmit() {
  return vi.fn().mockResolvedValue({ ok: true });
}

describe('ItemForm', () => {
  it('exposes the component as both a named and a default export', () => {
    expect(ItemForm).toBe(NamedItemForm);
  });

  it('renders one inline message below each field when an empty form is submitted', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ItemForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Create item' }));

    const expected = [
      ['Name', 'item-name', 'Name is required.'],
      ['SKU', 'item-sku', 'SKU is required.'],
      ['Quantity', 'item-quantity', 'Quantity is required.'],
    ];

    expect(screen.getAllByRole('alert')).toHaveLength(expected.length);

    for (const [label, inputId, message] of expected) {
      const input = screen.getByLabelText(label);
      expect(input).toHaveAttribute('id', inputId);
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-describedby', `${inputId}-error`);

      const errorElement = document.getElementById(`${inputId}-error`);
      expect(errorElement).toHaveAttribute('role', 'alert');
      expect(errorElement).toHaveAttribute('class', 'field-error');
      expect(errorElement).toHaveTextContent(message);
      expect(input.nextElementSibling).toBe(errorElement);
    }

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['Name', 'ab', 'Name must be at least 3 characters.'],
    ['SKU', 'abc', 'SKU must be 3-12 characters using A-Z, 0-9 and hyphens.'],
    ['Quantity', '0', 'Quantity must be a whole number of at least 1.'],
  ])('renders the schema message below an invalid %s value', async (label, value, message) => {
    const user = userEvent.setup();
    render(<ItemForm onSubmit={vi.fn()} />);

    const input = screen.getByLabelText(label);
    await user.type(input, value);
    await user.tab();

    expect(input).toHaveAttribute('aria-invalid', 'true');
    const errorElement = messageElementFor(label);
    expect(errorElement).toHaveAttribute('role', 'alert');
    expect(errorElement).toHaveTextContent(message);
    expect(errorElement.previousElementSibling).toBe(input);
  });

  it('clears the quantity message for a whole number of at least 1', async () => {
    const user = userEvent.setup();
    render(<ItemForm onSubmit={vi.fn()} />);
    const input = screen.getByLabelText('Quantity');

    await user.type(input, '0');
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Quantity must be a whole number of at least 1.',
    );

    await user.clear(input);
    await user.type(input, '3');
    await user.tab();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('clears a field message as it is corrected after a failed submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ItemForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Create item' }));
    const name = screen.getByLabelText('Name');
    expect(name).toHaveAttribute('aria-invalid', 'true');

    await user.type(name, VALID_ITEM.name);

    expect(name).toHaveAttribute('aria-invalid', 'false');
    expect(document.getElementById('item-name-error')).toBeNull();
    expect(document.getElementById('item-sku-error')).toHaveTextContent('SKU is required.');
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values once and resets the form when onSubmit resolves ok', async () => {
    const user = userEvent.setup();
    const onSubmit = validSubmit();
    render(<ItemForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Name'), `  ${VALID_ITEM.name}  `);
    await user.type(screen.getByLabelText('SKU'), ` ${VALID_ITEM.sku} `);
    await user.type(screen.getByLabelText('Quantity'), VALID_ITEM.quantity);
    await user.click(screen.getByRole('button', { name: 'Create item' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Widget', sku: 'WID-001', quantity: 4 });

    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue(''));
    expect(screen.getByLabelText('SKU')).toHaveValue('');
    expect(screen.getByLabelText('Quantity')).toHaveValue(null);
    expect(screen.getByRole('button', { name: 'Create item' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders field-level errors from an API failure below the field they name', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({
      ok: false,
      error: {
        response: {
          data: { message: 'Validation failed.', errors: { sku: 'SKU is already in use.' } },
        },
      },
    });
    render(<ItemForm onSubmit={onSubmit} />);

    await fillValidFields(user);
    await user.click(screen.getByRole('button', { name: 'Create item' }));

    const sku = screen.getByLabelText('SKU');
    await waitFor(() => expect(sku).toHaveAttribute('aria-invalid', 'true'));

    const errorElement = messageElementFor('SKU');
    expect(errorElement).toHaveAttribute('role', 'alert');
    expect(errorElement).toHaveTextContent('SKU is already in use.');
    expect(errorElement.previousElementSibling).toBe(sku);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByLabelText('Quantity')).toHaveAttribute('aria-invalid', 'false');
  });

  it('catches a rejected submit and renders the field errors it carries', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue({
      response: { data: { message: 'Conflict.', errors: { name: 'Name is already taken.' } } },
    });
    render(<ItemForm onSubmit={onSubmit} />);

    await fillValidFields(user);
    await user.click(screen.getByRole('button', { name: 'Create item' }));

    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true'));
    expect(messageElementFor('Name')).toHaveTextContent('Name is already taken.');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create item' })).toBeEnabled());
  });

  it('disables the submit button while the submit is pending', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    const onSubmit = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    render(<ItemForm onSubmit={onSubmit} />);

    await fillValidFields(user);
    const submit = screen.getByRole('button', { name: 'Create item' });
    await user.click(submit);

    await waitFor(() => expect(submit).toBeDisabled());

    await act(async () => {
      resolveSubmit({ ok: true });
    });

    expect(submit).toBeEnabled();
  });

  it('renders a Cancel button that calls onCancel when onCancel is supplied', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ItemForm onSubmit={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('omits the Cancel button when onCancel is not supplied', () => {
    render(<ItemForm onSubmit={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it('seeds the fields from initialValues and re-seeds when they change', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <ItemForm onSubmit={onSubmit} initialValues={{ name: 'Widget', sku: 'WID-001', quantity: 4 }} />,
    );

    expect(screen.getByLabelText('Name')).toHaveValue('Widget');
    expect(screen.getByLabelText('SKU')).toHaveValue('WID-001');
    expect(screen.getByLabelText('Quantity')).toHaveValue(4);

    await user.type(screen.getByLabelText('Name'), ' extra');
    expect(screen.getByLabelText('Name')).toHaveValue('Widget extra');

    rerender(
      <ItemForm onSubmit={onSubmit} initialValues={{ name: 'Widget', sku: 'WID-001', quantity: 4 }} />,
    );
    expect(screen.getByLabelText('Name')).toHaveValue('Widget extra');

    rerender(
      <ItemForm onSubmit={onSubmit} initialValues={{ name: 'Gadget', sku: 'GAD-002', quantity: 1 }} />,
    );
    expect(screen.getByLabelText('Name')).toHaveValue('Gadget');
    expect(screen.getByLabelText('SKU')).toHaveValue('GAD-002');
    expect(screen.getByLabelText('Quantity')).toHaveValue(1);
  });
});
