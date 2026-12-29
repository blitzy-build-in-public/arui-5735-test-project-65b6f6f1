import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { ItemManager } from './components/ItemManager.jsx';
import { ToastProvider } from './toast/ToastProvider.jsx';

/**
 * Application shell. The error boundary is outermost, so an unhandled render
 * error anywhere below it shows the fallback with its Retry control instead of
 * blanking the page; the toast provider sits inside the boundary, above the
 * screen, so every notification has a live region to render into; the item
 * screen is the innermost child.
 */
export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ItemManager />
      </ToastProvider>
    </ErrorBoundary>
  );
}
