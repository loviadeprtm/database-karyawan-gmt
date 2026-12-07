import React, {useState} from 'react';
import {CheckCircle2, FileSpreadsheet, Loader2, Upload, X} from 'lucide-react';
import * as XLSX from 'xlsx';
import {api} from '../services/api';

interface PayrollTaxModalProps {
  open: boolean;
  onClose: () => void;
}

interface ProcessSummary {
  fileName: string;
  totalRows: number;
  matchedRows: number;
  unmatchedNips: string[];
}

export const PayrollTaxModal: React.FC<PayrollTaxModalProps> = ({open, onClose}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<ProcessSummary | null>(null);

  if (!open) return null;

  const handleProcess = async () => {
    if (!selectedFile) {
      setError('Pilih file Excel Monthly Report DETAIL terlebih dahulu.');
      return;
    }

    setProcessing(true);
    setError('');
    setSummary(null);

    try {
      const [taxMap, arrayBuffer] = await Promise.all([
        api.getEmployeeTaxMap(),
        selectedFile.arrayBuffer(),
      ]);

      // Build case-insensitive / trimmed lookup map
      const normalizedTaxMap = new Map<
        string,
        {nik: string; noKontrak: string; statusPajak: string}
      >();
      Object.entries(taxMap).forEach(([nipKey, info]) => {
        normalizedTaxMap.set(String(nipKey).trim(), info);
      });

      const workbook = XLSX.read(arrayBuffer, {type: 'array'});
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('File Excel tidak memiliki worksheet.');
      }

      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        raw: false,
      });

      if (matrix.length <= 6) {
        throw new Error(
          'Struktur file tidak sesuai. Baris header (indeks ke-6) tidak ditemukan.',
        );
      }

      const INSERT_COL_IDX = 6; // After Day column (0..5)
      const HEADER_ROW_IDX = 6;
      const DATA_START_ROW_IDX = 8;
      const NIP_COL_IDX = 2;

      let totalDataRows = 0;
      let matchedRows = 0;
      const unmatchedNips: string[] = [];

      const updatedMatrix = matrix.map((row, rowIdx) => {
        const cloned = Array.isArray(row) ? [...row] : [];
        while (cloned.length < INSERT_COL_IDX) {
          cloned.push('');
        }

        if (rowIdx === HEADER_ROW_IDX) {
          cloned.splice(INSERT_COL_IDX, 0, 'NIK', 'No Kontrak', 'Status Pajak');
          return cloned;
        }

        if (rowIdx >= DATA_START_ROW_IDX) {
          const rawNip = String(cloned[NIP_COL_IDX] ?? '').trim();
          if (rawNip) {
            totalDataRows += 1;
            const info = normalizedTaxMap.get(rawNip);
            if (info) {
              matchedRows += 1;
              cloned.splice(
                INSERT_COL_IDX,
                0,
                info.nik || '',
                info.noKontrak || '',
                info.statusPajak || '',
              );
            } else {
              unmatchedNips.push(rawNip);
              cloned.splice(INSERT_COL_IDX, 0, '', '', '');
            }
          } else {
            cloned.splice(INSERT_COL_IDX, 0, '', '', '');
          }
          return cloned;
        }

        cloned.splice(INSERT_COL_IDX, 0, '', '', '');
        return cloned;
      });

      const newSheet = XLSX.utils.aoa_to_sheet(updatedMatrix);

      // Preserve & shift merged cells cleanly
      if (Array.isArray(sheet['!merges'])) {
        newSheet['!merges'] = sheet['!merges'].map((merge) => {
          const next = {
            s: {r: merge.s.r, c: merge.s.c},
            e: {r: merge.e.r, c: merge.e.c},
          };
          if (next.s.c >= INSERT_COL_IDX) {
            next.s.c += 3;
            next.e.c += 3;
          } else if (next.e.c >= INSERT_COL_IDX) {
            next.e.c += 3;
          }
          return next;
        });
      }

      // Preserve & insert column widths
      if (Array.isArray(sheet['!cols'])) {
        const cols = [...sheet['!cols']];
        while (cols.length < INSERT_COL_IDX) cols.push({wch: 14});
        cols.splice(INSERT_COL_IDX, 0, {wch: 20}, {wch: 20}, {wch: 14});
        newSheet['!cols'] = cols;
      } else {
        const cols: XLSX.ColInfo[] = [];
        for (let c = 0; c < INSERT_COL_IDX; c++) cols.push({wch: 16});
        cols.push({wch: 20}, {wch: 20}, {wch: 14});
        newSheet['!cols'] = cols;
      }

      workbook.Sheets[firstSheetName] = newSheet;

      const baseName = selectedFile.name.replace(/\.(xlsx|xls)$/i, '');
      const outputName = `${baseName}_PAJAK_GMT.xlsx`;
      XLSX.writeFile(workbook, outputName);

      setSummary({
        fileName: outputName,
        totalRows: totalDataRows,
        matchedRows,
        unmatchedNips,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses file laporan pajak payroll.',
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Laporan Pajak Payroll
              </h2>
              <p className="text-xs text-slate-500">
                Sisipkan kolom NIK, No Kontrak, dan Status Pajak ke Monthly Report DETAIL.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup modal laporan pajak"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">Aturan Struktur File Input:</p>
            <p>
              • Header tabel pada baris ke-7 (indeks 6), data karyawan mulai baris ke-9
              (indeks 8).
            </p>
            <p>• Kolom NIP berada di kolom C (indeks 2).</p>
            <p>
              • Sistem otomatis menyisipkan kolom <strong>NIK</strong>,{' '}
              <strong>No Kontrak</strong>, dan <strong>Status Pajak</strong> pada kolom G
              (indeks 6, setelah kolom Day).
            </p>
          </div>

          <label className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white p-5 text-center hover:border-teal-600 hover:bg-teal-50/30 transition-colors">
            <Upload className="h-6 w-6 text-slate-400" />
            <div className="text-sm font-medium text-slate-800">
              {selectedFile
                ? selectedFile.name
                : 'Klik untuk memilih file Monthly Report DETAIL (.xlsx / .xls)'}
            </div>
            <p className="text-xs text-slate-500">
              {selectedFile
                ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                : 'Format Excel .xlsx atau .xls'}
            </p>
            <input
              type="file"
              accept=".xlsx,.xls"
              className="sr-only"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setError('');
                setSummary(null);
              }}
            />
          </label>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {summary && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>File berhasil diproses dan diunduh: {summary.fileName}</span>
              </div>
              <p className="tabular-nums">
                Terpetakan: <strong>{summary.matchedRows}</strong> dari{' '}
                <strong>{summary.totalRows}</strong> baris NIP.
              </p>
              {summary.unmatchedNips.length > 0 && (
                <p className="text-amber-800">
                  NIP belum ada di map pajak ({summary.unmatchedNips.length}):{' '}
                  <span className="font-mono">
                    {summary.unmatchedNips.slice(0, 10).join(', ')}
                    {summary.unmatchedNips.length > 10 ? ', ...' : ''}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={processing || !selectedFile}
            onClick={handleProcess}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {processing && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{processing ? 'Memproses...' : 'Proses & Unduh Excel'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
