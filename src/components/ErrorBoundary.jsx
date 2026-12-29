import { Component, Fragment, createRef } from 'react';
import './ErrorBoundary.css';

/**
 * Catches errors thrown while rendering anywhere below it and shows a fallback
 * with a Retry control instead of letting the whole tree unmount.
 *
 * Mount it outermost so a single broken subtree cannot take down the rest of
 * the screen. The fallback deliberately reveals nothing about the failure — no
 * error message, stack trace or error object — because that detail can expose
 * internals to whoever is looking at the page.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children Subtree the boundary guards.
 * @param {(error: Error, errorInfo: import('react').ErrorInfo) => void} [props.onError]
 *   Called after an error is caught, for host applications that report errors
 *   to their own logging pipeline.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, retryKey: 0 };
    this.retryButtonRef = createRef();
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error);
    // Showing the fallback unmounts whatever held focus, so focus is placed on
    // the fallback's only control. It runs on first appearance and again after
    // every Retry that fails, keeping a keyboard user on the Retry button so a
    // second Enter retries instead of doing nothing.
    this.retryButtonRef.current?.focus();
    this.props.onError?.(error, errorInfo);
  }

  /**
   * Clears the error state and bumps the remount key, so Retry gives the
   * subtree a fresh mount and the failed operation runs again. If the error
   * recurs the boundary catches it again and the fallback returns.
   */
  handleRetry = () => {
    this.setState((state) => ({
      hasError: false,
      error: null,
      retryKey: state.retryKey + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary" role="alert">
          <h1 className="error-boundary__heading">Something went wrong</h1>
          <p className="error-boundary__message">
            An unexpected error occurred while showing this page. Try again, or reload the page if
            the problem continues.
          </p>
          <button
            ref={this.retryButtonRef}
            type="button"
            className="error-boundary__retry"
            onClick={this.handleRetry}
          >
            Retry
          </button>
        </div>
      );
    }

    return <Fragment key={this.state.retryKey}>{this.props.children}</Fragment>;
  }
}

export default ErrorBoundary;
