import React, {useEffect, useMemo, useState} from 'react';
import {CheckSquare, FileText, Printer, Square, X} from 'lucide-react';
import {
  PDF_ATTACHMENT_OPTIONS,
  type Karyawan,
  type PdfAttachmentKey,
} from '../types/employee';

interface DownloadPdfOptionsModalProps {
  open: boolean;
  targets: Karyawan[];
  onClose: () => void;
  onConfirm: (selectedAttachments: PdfAttachmentKey[]) => void;
}

export const DownloadPdfOptionsModal: React.FC<DownloadPdfOptionsModalProps> = ({
  open,
  targets,
  onClose,
  onConfirm,
}) => {
  const [selectedDocs, setSelectedDocs] = useState<Set<PdfAttachmentKey>>(new Set());

  useEffect(() => {
    if (open) {
      setSelectedDocs(new Set());
    }
  }, [open]);

  const availabilityCounts = useMemo(() => {
    const counts: Record<PdfAttachmentKey, number> = {
      Url_CV: 0,
      Url_KTP: 0,
      Url_KK: 0,
      Url_Ijazah: 0,
      Url_BPJS_TK: 0,
      Url_BPJS_Kesehatan: 0,
      Url_Doc_Resign: 0,
    };
    for (const emp of targets) {
      for (const opt of PDF_ATTACHMENT_OPTIONS) {
        const val = emp[opt.key];
        if (typeof val === 'string' && val.trim() !== '') {
          counts[opt.key] += 1;
        }
      }
    }
    return counts;
  }, [targets]);

  if (!open) return null;

  const toggleDoc = (key: PdfAttachmentKey) => {
    setSelectedDocs((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const allSelected =
    PDF_ATTACHMENT_OPTIONS.length > 0 &&
    selectedDocs.size === PDF_ATTACHMENT_OPTIONS.length;

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedDocs(new Set());
    } else {
      setSelectedDocs(new Set(PDF_ATTACHMENT_OPTIONS.map((o) => o.key)));
    }
  };

  const handleSubmit = () => {
    const orderedKeys = PDF_ATTACHMENT_OPTIONS.map((o) => o.key).filter((k) =>
      selectedDocs.has(k),
    );
    onConfirm(orderedKeys);
  };

  const isSingle = targets.length === 1;
  const singleEmp = isSingle ? targets[0] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Printer className="h-5 w-5 text-teal-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Opsi Download PDF
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {isSingle && singleEmp
                  ? `${singleEmp.Nama} · NIP ${singleEmp.NIP}`
                  : `${targets.length} karyawan akan digabungkan dalam 1 file PDF`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup opsi download PDF"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Pilih berkas dokumen yang ingin ikut digabungkan ke dalam PDF:
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                aria-pressed={allSelected}
                className={`min-h-[32px] inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  allSelected
                    ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
                    : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                }`}
              >
                {allSelected ? (
                  <CheckSquare className="h-3.5 w-3.5" />
                ) : (
                  <Square className="h-3.5 w-3.5" />
                )}
                <span>Pilih Semua Berkas</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 overflow-hidden">
            {/* Mandatory Biodata */}
            <label className="flex items-center justify-between gap-3 bg-slate-50/80 px-3.5 py-2.5 cursor-not-allowed">
              <div className="flex items-center gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked
                  disabled
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Biodata Profil Karyawan (Halaman Utama)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Wajib disertakan sebagai halaman pembuka profil
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                Wajib
              </span>
            </label>

            {/* Optional Attachments */}
            {PDF_ATTACHMENT_OPTIONS.map((opt) => {
              const checked = selectedDocs.has(opt.key);
              const count = availabilityCounts[opt.key];

              return (
                <label
                  key={opt.key}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                    checked ? 'bg-teal-50/40' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDoc(opt.key)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700 cursor-pointer"
                    />
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 truncate">
                        {opt.label}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-medium tabular-nums ${
                      count > 0 ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {isSingle
                      ? count > 0
                        ? 'Tersedia'
                        : 'Kosong'
                      : `${count}/${targets.length} ada`}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>
              Download PDF ({1 + selectedDocs.size} jenis dokumen)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
