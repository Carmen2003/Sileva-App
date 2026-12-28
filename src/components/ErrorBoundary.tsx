import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error handled gracefully via fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fcf9f6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#e7ddd2] rounded-2xl p-8 text-center shadow-sm">
            <h1 className="font-serif text-3xl font-semibold text-[#342923]">
              SILEVA STORE
            </h1>
            <p className="mt-3 text-sm text-[#57483f] leading-relaxed">
              Ocurrió un inconveniente inesperado al mostrar esta sección. Tus respuestas y
              cambios guardados siguen intactos en este navegador.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
