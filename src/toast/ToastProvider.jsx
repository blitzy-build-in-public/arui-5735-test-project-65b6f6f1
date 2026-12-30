import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TOAST_DISMISS_MS, ToastContext } from './toastContext.js';
import './toast.css';

/**
 * Holds the toast list and renders the live region that shows it.
 *
 * Each toast dismisses itself after TOAST_DISMISS_MS; its timer is cleared when
 * the toast is dismissed by hand and every remaining timer is cleared on
 * unmount, so no timer outlives the toast it belongs to.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((kind, message) => {
    nextIdRef.current += 1;
    const id = nextIdRef.current;
    setToasts((current) => [...current, { id, kind, message }]);
    const timer = setTimeout(() => {
      timersRef.current.delete(id);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TOAST_DISMISS_MS);
    timersRef.current.set(id, timer);
  }, []);

  const success = useCallback((message) => push('success', message), [push]);
  const error = useCallback((message) => push('error', message), [push]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ success, error, dismiss, toasts }),
    [success, error, dismiss, toasts],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast--${toast.kind}`}
            role={toast.kind === 'error' ? 'alert' : 'status'}
          >
            <span className="toast__message">{toast.message}</span>
            <button
              type="button"
              className="toast__dismiss"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;
