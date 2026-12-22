import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FirestoreErrorInfo, getQuotaUpgradeUrl, isQuotaExceededError } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  rawMessage: string;
  parsedInfo: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    rawMessage: '',
    parsedInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let parsedInfo: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message) as FirestoreErrorInfo;
      if (candidate && typeof candidate.error === 'string' && 'operationType' in candidate) {
        parsedInfo = candidate;
      }
    } catch {
      parsedInfo = null;
    }
    return {
      hasError: true,
      rawMessage: error.message || 'Ralat tidak dijangka berlaku.',
      parsedInfo,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, rawMessage: '', parsedInfo: null });
    window.location.reload();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const detail = this.state.parsedInfo?.error || this.state.rawMessage;
    const isQuota = isQuotaExceededError(detail);
    const isPermission = detail.toLowerCase().includes('permission');

    return (
      <div className="glass-canvas min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/80">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-slate-950">
            {isQuota
              ? 'Had Kuota Firestore Dicapai'
              : isPermission
              ? 'Akses Tidak Dibenarkan'
              : 'Ralat Aplikasi'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {isQuota
              ? 'Kuota harian percuma Firestore telah habis. Ia akan ditetapkan semula esok (tengah malam Waktu Pasifik).'
              : isPermission
              ? 'Akaun semasa tidak mempunyai kebenaran untuk operasi pangkalan data ini.'
              : 'Terdapat masalah semasa menyambung ke pangkalan data TemuFlow.'}
          </p>
          {this.state.parsedInfo && (
            <div className="mt-4 rounded-xl bg-slate-900/5 border border-slate-200/80 p-3 text-left text-xs text-slate-700 font-mono break-all">
              <div>Operasi: {this.state.parsedInfo.operationType}</div>
              <div>Laluan: {this.state.parsedInfo.path || '-'}</div>
              <div className="mt-1 text-slate-500">{this.state.parsedInfo.error}</div>
            </div>
          )}
          {isQuota && (
            <a
              href={getQuotaUpgradeUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#C9A44C]/60 bg-[#C9A44C]/15 px-4 py-2 text-xs font-bold text-[#173B2E] hover:bg-[#C9A44C]/25"
            >
              Buka Tetapan Kuota Firebase
            </a>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#173B2E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F2920] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Muat Semula Aplikasi</span>
          </button>
        </div>
      </div>
    );
  }
}
