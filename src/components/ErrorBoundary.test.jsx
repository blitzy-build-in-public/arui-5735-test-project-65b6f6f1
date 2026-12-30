import { useEffect } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary.jsx';

const FALLBACK_HEADING = 'Something went wrong';
const RAW_ERROR_MESSAGE = 'boom-secret';

describe('ErrorBoundary', () => {
  let consoleError;

  beforeEach(() => {
    // Child components below throw on purpose; keep React's own error logging
    // out of the test output while still being able to assert on it.
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders its children and no fallback when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>Healthy content</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Healthy content')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a friendly fallback with a button labelled exactly "Retry" when a child throws', () => {
    function ThrowingChild() {
      throw new Error(RAW_ERROR_MESSAGE);
    }

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    const fallback = screen.getByRole('alert');
    expect(within(fallback).getByRole('heading', { name: FALLBACK_HEADING })).toBeInTheDocument();

    const retry = within(fallback).getByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('type', 'button');
    expect(retry).toHaveTextContent(/^Retry$/);
    expect(retry.textContent).toBe('Retry');
  });

  it('moves focus onto the Retry button when the fallback appears', () => {
    function ThrowingChild() {
      throw new Error(RAW_ERROR_MESSAGE);
    }

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
  });

  it('keeps focus on the Retry button across a failed Retry so Enter retries again', async () => {
    const user = userEvent.setup();
    let attempts = 0;

    function AlwaysThrowingChild() {
      attempts += 1;
      throw new Error(RAW_ERROR_MESSAGE);
    }

    render(
      <ErrorBoundary>
        <AlwaysThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();

    const attemptsAfterFirstRender = attempts;
    await user.keyboard('{Enter}');

    expect(attempts).toBeGreaterThan(attemptsAfterFirstRender);
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();

    const attemptsAfterFirstRetry = attempts;
    await user.keyboard('{Enter}');

    expect(attempts).toBeGreaterThan(attemptsAfterFirstRetry);
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
  });

  it('never renders the error message or a stack trace in the fallback', () => {
    function ThrowingChild() {
      throw new Error(RAW_ERROR_MESSAGE);
    }

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    const fallback = screen.getByRole('alert');
    const rendered = fallback.textContent ?? '';

    expect(screen.queryByText(new RegExp(RAW_ERROR_MESSAGE))).not.toBeInTheDocument();
    expect(rendered).not.toMatch(new RegExp(RAW_ERROR_MESSAGE));
    expect(rendered).not.toMatch(/\n\s+at\s/);
    expect(rendered).not.toMatch(/\bat\s+\S*\s*\(/);
    expect(rendered).not.toMatch(/\.jsx?:\d+:\d+/);
    expect(fallback.querySelector('pre')).toBeNull();
  });

  it('recovers the subtree when Retry is clicked after a render error', async () => {
    const user = userEvent.setup();
    let shouldThrow = true;
    let mounts = 0;

    function FlakyChild() {
      useEffect(() => {
        mounts += 1;
      }, []);

      if (shouldThrow) throw new Error(RAW_ERROR_MESSAGE);
      return <p>Recovered content</p>;
    }

    render(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(mounts).toBe(0);

    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Recovered content')).toBeInTheDocument();
    expect(mounts).toBe(1);
  });

  it('shows the fallback again when the error recurs after a retry', async () => {
    const user = userEvent.setup();
    let attempts = 0;

    function AlwaysThrowingChild() {
      attempts += 1;
      throw new Error(RAW_ERROR_MESSAGE);
    }

    render(
      <ErrorBoundary>
        <AlwaysThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    const attemptsBeforeRetry = attempts;

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(attempts).toBeGreaterThan(attemptsBeforeRetry);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('reports the caught error through console.error and the optional onError callback', () => {
    const boom = new Error(RAW_ERROR_MESSAGE);
    const onError = vi.fn();

    function ThrowingChild() {
      throw boom;
    }

    render(
      <ErrorBoundary onError={onError}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(consoleError).toHaveBeenCalledWith('[ErrorBoundary]', boom);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBe(boom);
    expect(onError.mock.calls[0][1]).toEqual(expect.any(Object));
  });
});
