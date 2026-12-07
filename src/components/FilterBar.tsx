import React from 'react';
import {ChevronDown, ChevronUp, RotateCcw, Search, SlidersHorizontal, X} from 'lucide-react';
import {
  BPJS_OPTIONS,
  KETERANGAN_OPTIONS,
  type DropdownOptions,
  type FilterState,
  type Karyawan,
} from '../types/employee';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filters: FilterState;
  onFiltersChange: (next: FilterState) => void;
  onResetFilters: () => void;
  isFilterOpen: boolean;
  onToggleFilterOpen: () => void;
  dropdownOptions: DropdownOptions;
  employees: Karyawan[];
  showSupervisorFilter: boolean;
  selectedCount: number;
  onResetSelection: () => void;
  totalFiltered: number;
  totalAll: number;
}

function mergeOptions(base: string[], fromData: string[]): string[] {
  const map = new Map<string, string>();
  [...base, ...fromData].forEach((val) => {
    const trimmed = (val || '').trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!map.has(key)) {
      map.set(key, trimmed);
    }
  });
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'id'));
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  filters,
  onFiltersChange,
  onResetFilters,
  isFilterOpen,
  onToggleFilterOpen,
  dropdownOptions,
  employees,
  showSupervisorFilter,
  selectedCount,
  onResetSelection,
  totalFiltered,
  totalAll,
}) => {
  const activeFilterCount = [
    filters.workLocation,
    showSupervisorFilter ? filters.supervisor : '',
    filters.jabatan,
    filters.statusPajak,
    filters.bpjs,
    filters.keterangan,
    filters.contractExpiringOnly ? '1' : '',
  ].filter(Boolean).length;

  const workLocationOpts = mergeOptions(
    dropdownOptions.Work_Location,
    employees.map((e) => e.Work_Location),
  );
  const supervisorOpts = mergeOptions(
    dropdownOptions.Supervisor,
    employees.map((e) => e.Supervisor),
  );
  const jabatanOpts = mergeOptions(
    dropdownOptions.Jabatan,
    employees.map((e) => e.Jabatan),
  );
  const statusPajakOpts = mergeOptions(
    dropdownOptions.Status,
    employees.map((e) => e.Status),
  );
  const bpjsOpts = mergeOptions(
    [...BPJS_OPTIONS],
    employees.map((e) => e.BPJS),
  );

  return (
    <div className="sticky top-0 z-20 rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari Nama atau NIP karyawan..."
              aria-label="Cari Nama atau NIP karyawan"
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onToggleFilterOpen}
              className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isFilterOpen || activeFilterCount > 0
                  ? 'border-teal-600 bg-teal-50/60 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-teal-700 px-1.5 text-xs font-semibold text-white tabular-nums">
                  {activeFilterCount}
                </span>
              )}
              {isFilterOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>

            {(activeFilterCount > 0 || searchQuery) && (
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filter</span>
              </button>
            )}

            {selectedCount > 0 && (
              <button
                type="button"
                onClick={onResetSelection}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Pilihan ({selectedCount})</span>
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
          Menampilkan <span className="font-semibold text-slate-900">{totalFiltered}</span> dari{' '}
          <span className="font-semibold text-slate-900">{totalAll}</span> karyawan
        </div>
      </div>

      {isFilterOpen && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Work Location
              </label>
              <select
                value={filters.workLocation}
                onChange={(e) =>
                  onFiltersChange({...filters, workLocation: e.target.value})
                }
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="">Semua Lokasi</option>
                {workLocationOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {showSupervisorFilter && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Supervisor
                </label>
                <select
                  value={filters.supervisor}
                  onChange={(e) =>
                    onFiltersChange({...filters, supervisor: e.target.value})
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Semua Supervisor</option>
                  {supervisorOpts.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jabatan
              </label>
              <select
                value={filters.jabatan}
                onChange={(e) => onFiltersChange({...filters, jabatan: e.target.value})}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="">Semua Jabatan</option>
                {jabatanOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Status Pajak
              </label>
              <select
                value={filters.statusPajak}
                onChange={(e) =>
                  onFiltersChange({...filters, statusPajak: e.target.value})
                }
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="">Semua Status Pajak</option>
                {statusPajakOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                BPJS
              </label>
              <select
                value={filters.bpjs}
                onChange={(e) => onFiltersChange({...filters, bpjs: e.target.value})}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="">Semua BPJS</option>
                {bpjsOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Keterangan
              </label>
              <select
                value={filters.keterangan}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    keterangan: e.target.value,
                    contractExpiringOnly: false,
                  })
                }
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="">Semua Keterangan</option>
                {KETERANGAN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filters.contractExpiringOnly && (
            <div className="mt-3 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <span>
                Filter cepat aktif: menampilkan karyawan Aktif dengan kontrak habis atau &le; 30
                hari lagi.
              </span>
              <button
                type="button"
                onClick={() =>
                  onFiltersChange({...filters, contractExpiringOnly: false})
                }
                className="font-semibold underline hover:text-amber-950 cursor-pointer ml-3 shrink-0"
              >
                Matikan
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
