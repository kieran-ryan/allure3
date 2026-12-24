import { Component, type ComponentChildren } from "preact";

import { SectionError } from "./SectionError";

type ErrorBoundaryProps = {
  children: ComponentChildren;
  /** Names the broken part in the console. */
  name: string;
  /** The error is cleared and the children are rendered again when this value changes. */
  resetKey?: string;
  /** Render nothing instead of the error message, for parts the report is readable without. */
  silent?: boolean;
};

type ErrorBoundaryState = {
  failed: boolean;
  error?: unknown;
  resetKey?: string;
};

/**
 * Keeps an error thrown while rendering, or in an effect, inside the wrapped part of the report.
 * Errors in event handlers and requests don't reach it.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromProps({ resetKey }: ErrorBoundaryProps, state: ErrorBoundaryState) {
    return resetKey === state.resetKey ? null : { failed: false, error: undefined, resetKey };
  }

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, error };
  }

  componentDidCatch(error: unknown) {
    console.error(`Failed to render "${this.props.name}":`, error);
  }

  render({ children, silent }: ErrorBoundaryProps, { failed, error }: ErrorBoundaryState) {
    if (!failed) {
      return children;
    }

    return silent ? null : <SectionError error={error} />;
  }
}
