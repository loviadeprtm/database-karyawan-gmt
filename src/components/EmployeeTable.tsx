import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type {Karyawan, SortConfig, UserRole} from '../types/employee';
import {formatDateDisplay, getContractStatus} from '../utils/helpers';
import {EmployeeAvatar} from './CommonUI';

interface EmployeeTableProps {
  employees: Karyawan[];
  totalFiltered: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  loading: boolean;
  role: UserRole;
  selectedRowNums: Set<number>;
  onToggleSelect: (rowNum: number) => void;
  onToggleSelectAll: () => void;
  sortConfig: SortConfig | null;
  onSort: (key: keyof Karyawan) => void;
  onDetail: (employee: Karyawan) => void;
  onEdit: (employee: Karyawan) => void;
  onDelete: (employee: Karyawan) => void;
  onAddNew?: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

const DESKTOP_COLUMNS: {key: keyof Karyawan; label: string}[] = [
  {key: 'NIP', label: 'NIP'},
  {key: 'Nama', label: 'Nama'},
  {key: 'Jabatan', label: 'Jabatan'},
  {key: 'Work_Location', label: 'Work Location'},
  {key: 'Supervisor', label: 'Supervisor'},
  {key: 'Tanggal_Berakhir_Kontrak', label: 'Akhir Kontrak'},
  {key: 'Keterangan', label: 'Keterangan'},
];

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({length: total}, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  totalFiltered,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading,
  role,
  selectedRowNums,
  onToggleSelect,
  onToggleSelectAll,
  sortConfig,
  onSort,
  onDetail,
  onEdit,
  onDelete,
  onAddNew,
  onResetFilters,
  hasActiveFilters,
}) => {
  const canEdit = role === 'Super Admin' || role === 'User';
  const canDelete = role === 'Super Admin';

  const allOnPageSelected =
    employees.length > 0 && employees.every((e) => selectedRowNums.has(e.rowNum));

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startItem = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalFiltered);
  const pageNumbers = getPageNumbers(safePage, totalPages);

  const renderSortIcon = (key: keyof Karyawan) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ArrowUpDown className="h-3 w-3 text-slate-400" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-teal-700" />
    ) : (
      <ArrowDown className="h-3 w-3 text-teal-700" />
    );
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="divide-y divide-slate-100">
          {Array.from({length: 12}).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 px-3 py-2 animate-pulse">
              <div className="h-4 w-4 rounded bg-slate-200 shrink-0" />
              <div className="h-7 w-7 rounded-md bg-slate-200 shrink-0" />
              <div className="flex-1 grid grid-cols-2 md:grid-cols-6 gap-3">
                <div className="h-3.5 rounded bg-slate-200" />
                <div className="h-3.5 rounded bg-slate-200" />
                <div className="hidden md:block h-3.5 rounded bg-slate-200" />
                <div className="hidden md:block h-3.5 rounded bg-slate-200" />
                <div className="hidden md:block h-3.5 rounded bg-slate-200" />
                <div className="hidden md:block h-3.5 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (totalFiltered === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          {hasActiveFilters ? 'Tidak ada karyawan yang cocok' : 'Belum ada data karyawan'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
          {hasActiveFilters
            ? 'Ubah kata kunci pencarian atau setel ulang filter untuk melihat seluruh data karyawan.'
            : 'Mulai tambahkan data karyawan pertama untuk mengelola kepegawaian dan kontrak.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          ) : (
            canEdit &&
            onAddNew && (
              <button
                type="button"
                onClick={onAddNew}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Karyawan Baru</span>
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* 1. DESKTOP / LAPTOP: Dense Professional Data Table (md and up) */}
      <div className="hidden md:block overflow-x-auto max-h-[calc(100vh-12.5rem)] overflow-y-auto">
        <table className="w-full table-auto border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_#e2e8f0]">
            <tr className="text-slate-600">
              <th className="w-10 px-3 py-2.5 text-center">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={onToggleSelectAll}
                  aria-label="Pilih semua karyawan di halaman ini"
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer align-middle"
                />
              </th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Aksi</th>
              {DESKTOP_COLUMNS.map((col) => (
                <th key={col.key} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className="inline-flex items-center gap-1.5 text-left hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <span>{col.label}</span>
                    {renderSortIcon(col.key)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((emp) => {
              const isSelected = selectedRowNums.has(emp.rowNum);
              const contractInfo = getContractStatus(
                emp.Tanggal_Berakhir_Kontrak,
                emp.Keterangan,
              );
              const isResign = (emp.Keterangan || '').trim().toLowerCase() === 'resign';

              return (
                <tr
                  key={`${emp.rowNum}-${emp.NIP}`}
                  className={`transition-colors ${
                    isSelected ? 'bg-teal-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(emp.rowNum)}
                      aria-label={`Pilih ${emp.Nama}`}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer align-middle"
                    />
                  </td>

                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDetail(emp)}
                        title="Detail"
                        aria-label={`Detail ${emp.Nama}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(emp)}
                          title="Edit"
                          aria-label={`Edit ${emp.Nama}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(emp)}
                          title="Hapus"
                          aria-label={`Hapus ${emp.Nama}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-2 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {emp.NIP || '-'}
                  </td>

                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex items-center gap-2 min-w-[160px] max-w-[240px]">
                      <EmployeeAvatar
                        url={emp.Url_Foto}
                        name={emp.Nama}
                        sizeClass="h-7 w-7"
                        textClass="text-[10px]"
                      />
                      <button
                        type="button"
                        onClick={() => onDetail(emp)}
                        className="font-semibold text-xs text-slate-900 hover:text-teal-700 text-left truncate cursor-pointer"
                        title={emp.Nama}
                      >
                        {emp.Nama || '-'}
                      </button>
                    </div>
                  </td>

                  <td className="px-3 py-2 text-xs text-slate-700 whitespace-nowrap max-w-[180px] truncate" title={emp.Jabatan}>
                    {emp.Jabatan || '-'}
                  </td>

                  <td className="px-3 py-2 text-xs text-slate-700 whitespace-nowrap max-w-[180px] truncate" title={emp.Work_Location}>
                    {emp.Work_Location || '-'}
                  </td>

                  <td className="px-3 py-2 text-xs text-slate-700 whitespace-nowrap max-w-[160px] truncate" title={emp.Supervisor}>
                    {emp.Supervisor || '-'}
                  </td>

                  <td className="px-3 py-2 text-xs whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-slate-700 tabular-nums">
                        {formatDateDisplay(emp.Tanggal_Berakhir_Kontrak)}
                      </span>
                      {contractInfo.severity === 'expired' && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                          <span>{contractInfo.label}</span>
                        </span>
                      )}
                      {contractInfo.severity === 'expiring' && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Clock className="h-2.5 w-2.5 shrink-0" />
                          <span>{contractInfo.label}</span>
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-2 text-xs whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${
                        isResign
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {emp.Keterangan || '-'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 2. MOBILE / HP: Compact 2-line Card List (below md) */}
      <div className="md:hidden divide-y divide-slate-200">
        <div className="flex items-center justify-between bg-slate-50 px-3 py-2 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer min-h-[32px]">
            <input
              type="checkbox"
              checked={allOnPageSelected}
              onChange={onToggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            <span>Pilih Halaman ({employees.length})</span>
          </label>
          <button
            type="button"
            onClick={() => onSort('Nama')}
            className="inline-flex items-center gap-1 text-slate-600 font-medium min-h-[32px]"
          >
            <span>Urut Nama</span>
            {renderSortIcon('Nama')}
          </button>
        </div>

        {employees.map((emp) => {
          const isSelected = selectedRowNums.has(emp.rowNum);
          const isResign = (emp.Keterangan || '').trim().toLowerCase() === 'resign';
          const contractInfo = getContractStatus(
            emp.Tanggal_Berakhir_Kontrak,
            emp.Keterangan,
          );

          return (
            <div
              key={`mob-${emp.rowNum}-${emp.NIP}`}
              className={`px-3 py-2.5 space-y-1.5 ${
                isSelected ? 'bg-teal-50/50' : 'bg-white'
              }`}
            >
              {/* Baris 1: Checkbox + Avatar 32px + Nama (1 baris) + Badge Aktif/Resign */}
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(emp.rowNum)}
                  aria-label={`Pilih ${emp.Nama}`}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 shrink-0"
                />
                <EmployeeAvatar
                  url={emp.Url_Foto}
                  name={emp.Nama}
                  sizeClass="h-8 w-8"
                  textClass="text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => onDetail(emp)}
                  className="flex-1 min-w-0 text-left text-xs font-bold text-slate-900 truncate"
                >
                  {emp.Nama || '-'}
                </button>
                <span
                  className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    isResign
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {emp.Keterangan || '-'}
                </span>
              </div>

              {/* Baris 2: NIP • Jabatan • Work Location + Tombol ikon kecil di kanan bawah */}
              <div className="flex items-center justify-between gap-2 pl-6 min-w-0">
                <div className="min-w-0 flex-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="truncate">
                    <span className="font-mono text-slate-600 tabular-nums">
                      {emp.NIP || '-'}
                    </span>
                    {' • '}
                    {emp.Jabatan || '-'}
                    {' • '}
                    {emp.Work_Location || '-'}
                  </span>
                  {contractInfo.severity === 'expired' && (
                    <AlertTriangle
                      className="h-3 w-3 text-red-600 shrink-0"
                      aria-label={contractInfo.label}
                    />
                  )}
                  {contractInfo.severity === 'expiring' && (
                    <Clock
                      className="h-3 w-3 text-amber-600 shrink-0"
                      aria-label={contractInfo.label}
                    />
                  )}
                </div>

                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDetail(emp)}
                    aria-label={`Detail ${emp.Nama}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(emp)}
                      aria-label={`Edit ${emp.Nama}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-teal-700 hover:bg-teal-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(emp)}
                      aria-label={`Hapus ${emp.Nama}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-red-200 bg-white text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. PAGINATION BAR (Desktop & Mobile) */}
      <div className="border-t border-slate-200 bg-slate-50/80 px-3 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <span>Baris:</span>
            <select
              aria-label="Jumlah data per halaman"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="min-h-[32px] rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none cursor-pointer"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <span className="tabular-nums">
            Menampilkan{' '}
            <strong className="text-slate-900">
              {startItem.toLocaleString('id-ID')}–{endItem.toLocaleString('id-ID')}
            </strong>{' '}
            dari{' '}
            <strong className="text-slate-900">
              {totalFiltered.toLocaleString('id-ID')}
            </strong>{' '}
            data
          </span>
        </div>

        <nav
          aria-label="Navigasi Halaman"
          className="flex flex-wrap items-center gap-1 justify-between sm:justify-end"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="min-h-[32px] inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1">
            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`el-${idx}`} className="px-1.5 text-slate-400 select-none">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === safePage ? 'page' : undefined}
                  className={`min-h-[32px] min-w-[32px] rounded-md px-2 py-1 font-medium tabular-nums transition-colors cursor-pointer ${
                    item === safePage
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="min-h-[32px] inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <span>Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      </div>
    </div>
  );
};
