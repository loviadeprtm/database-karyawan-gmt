import React, {useState} from 'react';
import {Loader2, Plus, X} from 'lucide-react';
import {api} from '../services/api';
import type {DropdownOptions, DropdownType} from '../types/employee';

interface DropdownManagerModalProps {
  open: boolean;
  options: DropdownOptions;
  username: string;
  onClose: () => void;
  onOptionAdded: () => Promise<void>;
}

const CATEGORIES: {key: DropdownType; label: string}[] = [
  {key: 'Jabatan', label: 'Jabatan'},
  {key: 'Work_Location', label: 'Work Location'},
  {key: 'Cost_Center', label: 'Cost Center'},
  {key: 'Status', label: 'Status Pajak'},
  {key: 'Supervisor', label: 'Supervisor'},
];

export const DropdownManagerModal: React.FC<DropdownManagerModalProps> = ({
  open,
  options,
  username,
  onClose,
  onOptionAdded,
}) => {
  const [activeCategory, setActiveCategory] = useState<DropdownType>('Jabatan');
  const [newValue, setNewValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!open) return null;

  const currentItems = options[activeCategory] || [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const trimmed = newValue.trim();
    if (!trimmed) {
      setError('Masukkan nilai opsi baru terlebih dahulu.');
      return;
    }
    if (currentItems.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setError(`"${trimmed}" sudah terdaftar pada kategori ${activeCategory}.`);
      return;
    }

    setSubmitting(true);
    try {
      const msg = await api.addNewDropdownOption(activeCategory, trimmed, username);
      setNewValue('');
      setSuccessMsg(msg);
      await onOptionAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah opsi dropdown.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[88vh]">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Kelola Opsi Dropdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan pilihan baru untuk kolom referensi master karyawan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup modal dropdown"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.key);
                  setError('');
                  setSuccessMsg('');
                }}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCategory === cat.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label} ({(options[cat.key] || []).length})
              </button>
            ))}
          </div>

          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder={`Tambah ${CATEGORIES.find((c) => c.key === activeCategory)?.label} baru...`}
              disabled={submitting}
              className="flex-1 min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Tambah Opsi</span>
            </button>
          </form>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {successMsg}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {currentItems.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">
                Belum ada opsi pada kategori ini.
              </p>
            ) : (
              currentItems.map((item, idx) => (
                <div
                  key={`${activeCategory}-${item}-${idx}`}
                  className="flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-800"
                >
                  <span>{item}</span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    #{idx + 1}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
