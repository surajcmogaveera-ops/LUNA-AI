import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Component ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="rounded border border-rose-500/30 bg-rose-500/5 p-6 text-sm">
          <div className="flex items-center gap-2 font-display font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            <span>{this.props.fallbackTitle || 'Module Rendering Fault'}</span>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-600 dark:text-slate-300">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="mt-4 inline-flex items-center gap-1.5 rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
