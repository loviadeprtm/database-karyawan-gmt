import React, {useState} from 'react';
import {AlertTriangle, Download, Loader2, WifiOff, X} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {
  COMPANY_LOGO_FALLBACK,
  COMPANY_LOGO_URL,
  getDriveImageUrls,
  getInitials,
} from '../utils/helpers';

interface CompanyLogoProps {
  className?: string;
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({className = 'h-9 w-9'}) => {
  const [stage, setStage] = useState<'local' | 'primary' | 'fallback' | 'svg'>('local');

  if (stage === 'svg') {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-lg bg-slate-900 text-teal-400 font-bold tracking-tight select-none shrink-0`}
        aria-label="PT Ganda Mady Indotama"
      >
        GMT
      </div>
    );
  }

  const src =
    stage === 'local'
      ? '/logo.png'
      : stage === 'primary'
        ? COMPANY_LOGO_URL
        : COMPANY_LOGO_FALLBACK;

  return (
    <img
      src={src}
      alt="Logo PT Ganda Mady Indotama"
      referrerPolicy="no-referrer"
      onError={() =>
        setStage((prev) =>
          prev === 'local' ? 'primary' : prev === 'primary' ? 'fallback' : 'svg',
        )
      }
      className={`${className} object-contain rounded-lg bg-white shrink-0`}
    />
  );
};

interface EmployeeAvatarProps {
  url?: string;
  name: string;
  sizeClass?: string;
  textClass?: string;
  onClick?: () => void;
}

export const EmployeeAvatar: React.FC<EmployeeAvatarProps> = ({
  url,
  name,
  sizeClass = 'h-9 w-9',
  textClass = 'text-xs',
  onClick,
}) => {
  const {primary, fallback} = getDriveImageUrls(url);
  const [stage, setStage] = useState<'primary' | 'fallback' | 'initials'>(
    primary ? 'primary' : 'initials',
  );

  React.useEffect(() => {
    setStage(primary ? 'primary' : 'initials');
  }, [primary]);

  const activeSrc = stage === 'primary' ? primary : stage === 'fallback' ? fallback : null;

  const content = activeSrc ? (
    <img
      src={activeSrc}
      alt={`Foto ${name}`}
      referrerPolicy="no-referrer"
      onError={() => {
        if (stage === 'primary' && fallback) {
          setStage('fallback');
        } else {
          setStage('initials');
        }
      }}
      className={`${sizeClass} rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0`}
    />
  ) : (
    <div
      className={`${sizeClass} ${textClass} rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-semibold flex items-center justify-center shrink-0 select-none`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group relative rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer shrink-0"
        title="Klik untuk memperbesar foto"
      >
        {content}
      </button>
    );
  }

  return content;
};

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5 text-teal-700" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-teal-700" />
          <span>Pasang iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Pasang di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal pl-4">
                <li>
                  Ketuk tombol <strong className="text-slate-900">Bagikan (Share)</strong> pada
                  bilah bawah Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih{' '}
                  <strong className="text-slate-900">Tambah ke Layar Utama (Add to Home Screen)</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-sm"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700 shrink-0" />
      <span>Mode Offline — Koneksi internet terputus</span>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              variant === 'danger' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer ${
              variant === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
