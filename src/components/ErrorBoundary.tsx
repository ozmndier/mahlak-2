import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error) {
    console.error('MAHLAK ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F6F2]">
          <div className="glass-panel-strong max-w-md w-full rounded-3xl p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FDECEC] text-[#9B2C2C] flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-semibold text-[#1A1E1C] mb-2">
              حدث خطأ غير متوقع / Something went wrong
            </h1>
            <p className="text-sm text-[#5B645F] mb-6 leading-relaxed break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="liquid-btn inline-flex items-center gap-2 bg-[#0F4C3A] text-white px-5 py-2.5 rounded-2xl text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تحميل الصفحة / Reload</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
