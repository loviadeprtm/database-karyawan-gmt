import React, {useCallback, useEffect, useState} from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Calendar,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {api} from '../services/api';
import type {MutasiLog, UserRole} from '../types/employee';
import {
  formatDateDisplay,
  getMutasiActivityMeta,
  getMutasiChanges,
} from '../utils/helpers';

interface MutasiLogsModalProps {
  open: boolean;
  role: UserRole;
  supervisorAccess: string;
  onClose: () => void;
}

export const MutasiLogsModal: React.FC<MutasiLogsModalProps> = ({
  open,
  role,
  supervisorAccess,
  onClose,
}) => {
  const [logs, setLogs] = useState<MutasiLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMutasiLogs(role, supervisorAccess, '');
      setLogs(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat rekap riwayat mutasi karyawan.',
      );
    } finally {
      setLoading(false);
    }
  }, [role, supervisorAccess]);

  useEffect(() => {
    if (open) {
      fetchLogs();
    }
  }, [open, fetchLogs]);

  if (!open) return null;

  const filtered = logs.filter((log) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const meta = getMutasiActivityMeta(log.Jenis_Aktivitas);
    return (
      (log.Nama || '').toLowerCase().includes(q) ||
      (log.NIP || '').toLowerCase().includes(q) ||
      (log.Jenis_Aktivitas || '').toLowerCase().includes(q) ||
      meta.label.toLowerCase().includes(q) ||
      (log.Tanggal_Efektif || '').toLowerCase().includes(q) ||
      (log.Keterangan_Detail || '').toLowerCase().includes(q) ||
      (log.Lokasi_Lama || '').toLowerCase().includes(q) ||
      (log.Lokasi_Baru || '').toLowerCase().includes(q) ||
      (log.CostCenter_Lama || '').toLowerCase().includes(q) ||
      (log.CostCenter_Baru || '').toLowerCase().includes(q) ||
      (log.Jabatan_Lama || '').toLowerCase().includes(q) ||
      (log.Jabatan_Baru || '').toLowerCase().includes(q) ||
      (log.Supervisor_Lama || '').toLowerCase().includes(q) ||
      (log.Supervisor_Baru || '').toLowerCase().includes(q) ||
      (log.Diubah_Oleh || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-6xl rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ArrowRightLeft className="h-5 w-5 text-teal-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Rekap Riwayat Perpindahan & Status Karyawan
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Kronologi mutasi penempatan, resign, dan aktivasi kembali (rejoin)
                {role === 'User' && supervisorAccess
                  ? ` · Tim ${supervisorAccess}`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup riwayat mutasi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Refresh Bar */}
        <div className="border-b border-slate-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari Nama, NIP, Aktivitas, Lokasi, Jabatan, atau Keterangan..."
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

        {/* Body Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center py-14 text-sm text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
              <span>Memuat riwayat perpindahan & status...</span>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-sm text-red-700">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada catatan perpindahan atau status karyawan yang ditemukan.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Waktu Log</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Aktivitas & Tgl Efektif</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">NIP</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Nama Karyawan</th>
                  <th className="px-4 py-3 font-semibold">Keterangan & Perubahan Penempatan</th>
                  <th className="px-4 py-3 font-semibold whitespace-nowrap">Diubah Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((log, idx) => {
                  const meta = getMutasiActivityMeta(log.Jenis_Aktivitas);
                  const changes = getMutasiChanges(log);
                  const hasEfektif = Boolean(
                    log.Tanggal_Efektif && log.Tanggal_Efektif.trim(),
                  );
                  const hasDetail = Boolean(
                    log.Keterangan_Detail && log.Keterangan_Detail.trim(),
                  );

                  return (
                    <tr
                      key={`${log.timestamp}-${log.NIP}-${idx}`}
                      className="hover:bg-slate-50/70 align-top"
                    >
                      <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {log.timestamp || '-'}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          {hasEfektif && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 tabular-nums">
                              <Calendar className="h-3 w-3 text-slate-400" />
                              <span>{formatDateDisplay(log.Tanggal_Efektif)}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-800 tabular-nums whitespace-nowrap">
                        {log.NIP || '-'}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {log.Nama || '-'}
                      </td>
                      <td className="px-4 py-2.5 space-y-1.5 min-w-[260px]">
                        {hasDetail && (
                          <p className="text-slate-700 leading-relaxed">
                            {log.Keterangan_Detail}
                          </p>
                        )}
                        {changes.length > 0 && (
                          <div className="space-y-1">
                            {changes.map((c) => (
                              <div
                                key={c.label}
                                className="flex flex-wrap items-center gap-1.5 text-xs"
                              >
                                <span className="font-semibold text-slate-600 min-w-[82px]">
                                  {c.label}:
                                </span>
                                <span className="text-slate-500 line-through decoration-slate-400">
                                  {c.oldVal}
                                </span>
                                <ArrowRight className="h-3 w-3 text-teal-700 shrink-0" />
                                <span className="font-semibold text-teal-800">
                                  {c.newVal}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        {!hasDetail && changes.length === 0 && (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {log.Diubah_Oleh || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">Total: {filtered.length} catatan aktivitas</span>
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
