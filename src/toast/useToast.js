import { useContext } from 'react';
import { ToastContext } from './toastContext.js';

/**
 * The toast context value: `{ success(message), error(message), dismiss(id), toasts }`.
 *
 * Throws outside a ToastProvider: a toast raised with no region to render it
 * would otherwise be dropped silently.
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (context === null) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return context;
}

export default useToast;
