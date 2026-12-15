import {
  Component,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react';

// @lat: [[operator-dashboard#Web client#Components#Error Boundary]]
interface BoundaryProps {
  readonly label: string;
  readonly children: ReactNode;
}

interface BoundaryState {
  readonly error: Error | undefined;
}

export class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: undefined };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // biome-ignore lint/suspicious/noConsole: an island crash must be reported
    console.error(
      `[${this.props.label}] island crashed`,
      error,
      info.componentStack,
    );
  }

  override render(): ReactNode {
    if (this.state.error !== undefined) {
      return (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 p-4"
        >
          <p className="text-sm font-medium text-destructive">
            {this.props.label} hit an unexpected error.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {this.state.error.message}
          </p>
          <button
            type="button"
            className="mt-3 rounded border px-2 py-1 text-xs hover:bg-muted"
            onClick={() => this.setState({ error: undefined })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function withErrorBoundary<P extends object>(
  View: ComponentType<P>,
  label: string,
): ComponentType<P> {
  function Wrapped(props: P) {
    return (
      <ErrorBoundary label={label}>
        <View {...props} />
      </ErrorBoundary>
    );
  }
  Wrapped.displayName = `WithErrorBoundary(${View.displayName ?? View.name})`;
  return Wrapped;
}
