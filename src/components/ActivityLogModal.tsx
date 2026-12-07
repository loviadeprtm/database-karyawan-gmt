import React, {useEffect, useState} from 'react';
import {History, Loader2, RefreshCw, Search, X} from 'lucide-react';
import {api} from '../services/api';
import type {ActivityLog, UserRole} from '../types/employee';

interface ActivityLogModalProps {
  open: boolean;
  role: UserRole;
  onClose: () => void;
}

export const ActivityLogModal: React.FC<ActivityLogModalProps> = ({
  open,
  role,
  onClose,
}) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getActivityLogs(role);
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat history aktivitas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchLogs();
    }
  }, [open]);

  if (!open) return null;

  const filtered = logs.filter((log) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      (log.username || '').toLowerCase().includes(q) ||
      (log.action || '').toLowerCase().includes(q) ||
      (log.detail || '').toLowerCase().includes(q) ||
      (log.timestamp || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[88vh]">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-slate-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">History Activity Logs</h2>
              <p className="text-xs text-slate-500">
                Riwayat perubahan dan aktivitas pengguna sistem.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup log aktivitas"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari username, aksi, atau detail..."
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={fetchLogs}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-14 text-sm text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memuat log aktivitas...</span>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-sm text-red-700">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada catatan aktivitas yang ditemukan.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Waktu</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Pengguna</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Aksi</th>
                  <th className="px-4 py-3 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((log, idx) => (
                  <tr key={`${log.timestamp}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {log.timestamp || '-'}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                      {log.username || '-'}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-teal-800 whitespace-nowrap">
                      {log.action || '-'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 leading-relaxed">
                      {log.detail || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">Total: {filtered.length} entri</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
