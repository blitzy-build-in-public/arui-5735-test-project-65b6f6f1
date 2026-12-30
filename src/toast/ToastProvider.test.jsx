import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from './ToastProvider.jsx';
import { TOAST_DISMISS_MS } from './toastContext.js';
import { useToast } from './useToast.js';

// Vitest does not load stylesheets into jsdom, so the toast rules are read from
// the file the provider imports and checked as declarations. Vitest runs from
// the repository root.
const toastStylesheet = readFileSync(resolve(process.cwd(), 'src/toast/toast.css'), 'utf8');

function ProviderWrapper({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}

/**
 * Declarations of the one rule written for `selector` in the toast stylesheet.
 * Comments are stripped first, so a comment inside a rule cannot be read as a
 * declaration.
 */
function declarationsFor(stylesheet, selector) {
  const source = stylesheet.replace(/\/\*[\s\S]*?\*\//g, '');
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(source);
  if (!block) throw new Error(`No rule for ${selector} in toast.css`);
  const declarations = {};
  for (const entry of block[1].split(';')) {
    const separator = entry.indexOf(':');
    if (separator === -1) continue;
    declarations[entry.slice(0, separator).trim()] = entry.slice(separator + 1).trim();
  }
  return declarations;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('ToastProvider', () => {
  it('shows a success toast with role status inside the polite live region', () => {
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.success('Item created.');
    });

    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Item created.');
    expect(toast).toHaveClass('toast', 'toast--success');
    const region = document.querySelector('.toast-region');
    expect(region).toContainElement(toast);
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'false');
    expect(screen.getByRole('button', { name: 'Dismiss notification' })).toBeInTheDocument();
  });

  it('shows an error toast with role alert', () => {
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.error('Could not reach the server.');
    });

    const toast = screen.getByRole('alert');
    expect(toast).toHaveTextContent('Could not reach the server.');
    expect(toast).toHaveClass('toast', 'toast--error');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('appends each toast with its own id and keeps them all visible', () => {
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.success('Item created.');
      result.current.error('Item deleted.');
    });

    expect(result.current.toasts).toHaveLength(2);
    expect(new Set(result.current.toasts.map((toast) => toast.id)).size).toBe(2);
    expect(screen.getByRole('status')).toHaveTextContent('Item created.');
    expect(screen.getByRole('alert')).toHaveTextContent('Item deleted.');
  });

  it('removes a toast when its dismiss button is clicked', async () => {
    const user = userEvent.setup();
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.error('Something went wrong. Please try again.');
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(result.current.toasts).toEqual([]);
  });

  it('dismisses a toast on its own after 5000 ms', () => {
    expect(TOAST_DISMISS_MS).toBe(5000);
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.success('Item updated.');
    });

    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(result.current.toasts).toEqual([]);
  });

  it('clears the timer of a toast dismissed by hand', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.error('Item deleted.');
    });
    expect(vi.getTimerCount()).toBe(1);

    act(() => {
      result.current.dismiss(result.current.toasts[0].id);
    });

    expect(vi.getTimerCount()).toBe(0);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('clears every pending timer when the provider unmounts', () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useToast(), { wrapper: ProviderWrapper });

    act(() => {
      result.current.success('Item created.');
      result.current.error('Rate limited.');
    });
    expect(vi.getTimerCount()).toBe(2);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('throws when useToast is called outside a ToastProvider', () => {
    function OutsideConsumer() {
      useToast();
      return null;
    }

    expect(() => render(<OutsideConsumer />)).toThrow(
      'useToast must be used inside a ToastProvider',
    );
  });
});

describe('toast pointer hit testing', () => {
  it('lets pointer events reach the controls a toast card sits over', () => {
    // The region and the card are transparent to the pointer, so a row control
    // under a visible toast still receives the click it was aimed at.
    expect(declarationsFor(toastStylesheet, '.toast-region')['pointer-events']).toBe('none');
    expect(declarationsFor(toastStylesheet, '.toast')['pointer-events']).toBe('none');
  });

  it('keeps the dismiss control interactive', () => {
    expect(declarationsFor(toastStylesheet, '.toast__dismiss')['pointer-events']).toBe('auto');
  });
});
