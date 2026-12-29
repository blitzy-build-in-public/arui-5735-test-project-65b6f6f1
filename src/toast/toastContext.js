import { createContext } from 'react';

/** How long a toast stays on screen before it dismisses itself. */
export const TOAST_DISMISS_MS = 5000;

/**
 * The value a ToastProvider fills in: `{ success, error, dismiss, toasts }`.
 *
 * The context lives in its own module so the provider and the hook that reads
 * it do not import each other.
 */
export const ToastContext = createContext(null);
