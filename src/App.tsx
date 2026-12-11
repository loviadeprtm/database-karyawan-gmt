import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Database,
  FileDown,
  FileSpreadsheet,
  History,
  ListChecks,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Printer,
  RefreshCw,
  Sliders,
  X,
} from 'lucide-react';
import {ActivityLogModal} from './components/ActivityLogModal';
import {
  CompanyLogo,
  ConfirmDialog,
  OfflineIndicator,
  PWAInstallButton,
} from './components/CommonUI';
import {DownloadPdfOptionsModal} from './components/DownloadPdfOptionsModal';
import {DropdownManagerModal} from './components/DropdownManagerModal';
import {EmployeeDetailModal} from './components/EmployeeDetailModal';
import {EmployeeFormModal} from './components/EmployeeFormModal';
import {EmployeeTable} from './components/EmployeeTable';
import {FilterBar} from './components/FilterBar';
import {KPICards} from './components/KPICards';
import {LoginScreen} from './components/LoginScreen';
import {MutasiLogsModal} from './components/MutasiLogsModal';
import {PayrollTaxModal} from './components/PayrollTaxModal';
import {api} from './services/api';
import type {
  DropdownOptions,
  FilterState,
  Karyawan,
  PdfAttachmentKey,
  SortConfig,
  UserSession,
} from './types/employee';
import {exportMasterExcel} from './utils/excelExport';
import {isContractExpiringOrExpired, parseFlexibleDate} from './utils/helpers';
import {generateEmployeesPDF} from './utils/pdfExport';

const SESSION_STORAGE_KEY = 'gmt_karyawan_session_v1';

const INITIAL_FILTERS: FilterState = {
  workLocation: '',
  supervisor: '',
  jabatan: '',
  statusPajak: '',
  bpjs: '',
  keterangan: '',
  contractExpiringOnly: false,
};

const EMPTY_DROPDOWNS: DropdownOptions = {
  Jabatan: [],
  Work_Location: [],
  Cost_Center: [],
  Status: [],
  Supervisor: [],
};

function loadStoredSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (parsed.username && parsed.role) {
      return {
        username: String(parsed.username),
        role: parsed.role,
        supervisorAccess: String(parsed.supervisorAccess || ''),
      };
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => loadStoredSession());

  const [employees, setEmployees] = useState<Karyawan[]>([]);
  const [dropdownOptions, setDropdownOptions] = useState<DropdownOptions>(EMPTY_DROPDOWNS);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  // Search, Filters, Sort, Selection
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<SortConfig | null>({
    key: 'NIP',
    direction: 'desc',
  });
  const [selectedRowNums, setSelectedRowNums] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Navigation & Modals
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [detailEmployee, setDetailEmployee] = useState<Karyawan | null>(null);
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    employee: Karyawan | null;
  }>({open: false, mode: 'create', employee: null});
  const [deleteTarget, setDeleteTarget] = useState<Karyawan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [payrollModalOpen, setPayrollModalOpen] = useState(false);
  const [dropdownModalOpen, setDropdownModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [mutasiModalOpen, setMutasiModalOpen] = useState(false);
  const [pdfModalTargets, setPdfModalTargets] = useState<Karyawan[] | null>(null);

  // PDF generation progress & Toast
  const [pdfProgress, setPdfProgress] = useState<string | null>(null);
  const [toast, setToast] = useState<{type: 'success' | 'error'; message: string} | null>(
    null,
  );

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({type, message});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchAllData = useCallback(async (activeSession: UserSession) => {
    setLoadingData(true);
    setDataError('');
    try {
      const [empData, optsData] = await Promise.all([
        api.getKaryawanData(
          activeSession.username,
          activeSession.role,
          activeSession.supervisorAccess,
        ),
        api.getDropdownOptions(),
      ]);
      setEmployees(empData);
      setDropdownOptions(optsData);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Gagal memuat data dari server.',
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      fetchAllData(session);
    }
  }, [session, fetchAllData]);

  const handleLoginSuccess = (newSession: UserSession) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(newSession));
    setSession(newSession);
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setSelectedRowNums(new Set());
  };

  const handleConfirmSignOut = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setSignOutConfirmOpen(false);
    setSession(null);
    setEmployees([]);
    setSelectedRowNums(new Set());
  };

  const refreshDropdownOptions = async () => {
    try {
      const opts = await api.getDropdownOptions();
      setDropdownOptions(opts);
    } catch {
      // ignore
    }
  };

  // Role capabilities
  const isSuperAdmin = session?.role === 'Super Admin';
  const isAdmin = session?.role === 'Admin';
  const isSupervisor = session?.role === 'User';

  const showKPICards = isSuperAdmin || isAdmin;
  const canAddOrEdit = isSuperAdmin || isSupervisor;
  const canPayrollTax = isSuperAdmin || isAdmin;
  const showSupervisorFilter = isSuperAdmin || isAdmin;

  // Filtered + Sorted Employees
  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = employees.filter((emp) => {
      if (q) {
        const matchName = (emp.Nama || '').toLowerCase().includes(q);
        const matchNip = (emp.NIP || '').toLowerCase().includes(q);
        if (!matchName && !matchNip) return false;
      }

      if (
        filters.workLocation &&
        (emp.Work_Location || '').trim().toLowerCase() !==
          filters.workLocation.toLowerCase()
      ) {
        return false;
      }

      if (
        showSupervisorFilter &&
        filters.supervisor &&
        (emp.Supervisor || '').trim().toLowerCase() !== filters.supervisor.toLowerCase()
      ) {
        return false;
      }

      if (
        filters.jabatan &&
        (emp.Jabatan || '').trim().toLowerCase() !== filters.jabatan.toLowerCase()
      ) {
        return false;
      }

      if (
        filters.statusPajak &&
        (emp.Status || '').trim().toLowerCase() !== filters.statusPajak.toLowerCase()
      ) {
        return false;
      }

      if (filters.bpjs) {
        const empBpjs = (emp.BPJS || '').trim().toLowerCase();
        const targetBpjs = filters.bpjs.trim().toLowerCase();
        const normalizedEmp = empBpjs === '6 persen' ? '6 persern' : empBpjs;
        const normalizedTarget = targetBpjs === '6 persen' ? '6 persern' : targetBpjs;
        if (normalizedEmp !== normalizedTarget) {
          return false;
        }
      }

      if (
        filters.keterangan &&
        (emp.Keterangan || '').trim().toLowerCase() !== filters.keterangan.toLowerCase()
      ) {
        return false;
      }

      if (filters.contractExpiringOnly && !isContractExpiringOrExpired(emp)) {
        return false;
      }

      return true;
    });

    if (!sortConfig) return matches;

    const {key, direction} = sortConfig;
    const isDateCol =
      key === 'Tanggal_Join' ||
      key === 'Tanggal_Awal_Kontrak' ||
      key === 'Tanggal_Berakhir_Kontrak' ||
      key === 'Tanggal_Resign';

    return [...matches].sort((a, b) => {
      const valA = a[key] ?? '';
      const valB = b[key] ?? '';

      let cmp = 0;
      if (isDateCol) {
        const dA = parseFlexibleDate(valA)?.getTime() ?? 0;
        const dB = parseFlexibleDate(valB)?.getTime() ?? 0;
        cmp = dA - dB;
      } else {
        cmp = String(valA).localeCompare(String(valB), 'id', {
          numeric: true,
          sensitivity: 'base',
        });
      }

      return direction === 'asc' ? cmp : -cmp;
    });
  }, [employees, searchQuery, filters, sortConfig, showSupervisorFilter]);

  // Reset to page 1 whenever search, filters, or pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filters, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedEmployees = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEmployees.slice(start, start + pageSize);
  }, [filteredEmployees, safePage, pageSize]);

  const handleSort = (key: keyof Karyawan) => {
    setSortConfig((prev) => {
      if (prev && prev.key === key) {
        return {key, direction: prev.direction === 'asc' ? 'desc' : 'asc'};
      }
      return {key, direction: 'asc'};
    });
  };

  const handleToggleSelect = (rowNum: number) => {
    setSelectedRowNums((prev) => {
      const next = new Set(prev);
      if (next.has(rowNum)) {
        next.delete(rowNum);
      } else {
        next.add(rowNum);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const allPageSelected =
      paginatedEmployees.length > 0 &&
      paginatedEmployees.every((e) => selectedRowNums.has(e.rowNum));

    setSelectedRowNums((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        paginatedEmployees.forEach((e) => next.delete(e.rowNum));
      } else {
        paginatedEmployees.forEach((e) => next.add(e.rowNum));
      }
      return next;
    });
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
  };

  const handleOpenPdfOptions = (targetList?: Karyawan[]) => {
    const listToExport =
      targetList ??
      (selectedRowNums.size > 0
        ? filteredEmployees.filter((e) => selectedRowNums.has(e.rowNum))
        : filteredEmployees);

    if (listToExport.length === 0) {
      showToast('error', 'Tidak ada data karyawan yang dipilih atau tampil untuk dicetak.');
      return;
    }

    setPdfModalTargets(listToExport);
  };

  const handleConfirmDownloadPDF = async (selectedAttachments: PdfAttachmentKey[]) => {
    const listToExport = pdfModalTargets;
    if (!listToExport || listToExport.length === 0) return;

    setPdfModalTargets(null);
    setPdfProgress(`Menyiapkan PDF (0/${listToExport.length})...`);
    try {
      await generateEmployeesPDF(listToExport, selectedAttachments, (message) => {
        setPdfProgress(message);
      });
      showToast('success', `PDF profil berhasil diunduh (${listToExport.length} karyawan).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal membuat file PDF profil.',
      );
    } finally {
      setPdfProgress(null);
    }
  };

  const handleExportMasterExcelAll = () => {
    if (filteredEmployees.length === 0) {
      showToast('error', 'Tidak ada data di tabel untuk diekspor.');
      return;
    }
    try {
      exportMasterExcel(filteredEmployees);
      showToast(
        'success',
        `Master Excel berhasil diunduh (${filteredEmployees.length} baris, 25 kolom).`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengekspor Master Excel.',
      );
    }
  };

  const handleExportMasterExcelSelected = () => {
    const selectedList = employees.filter((e) => selectedRowNums.has(e.rowNum));
    if (selectedList.length === 0) {
      showToast(
        'error',
        'Centang minimal 1 karyawan di tabel terlebih dahulu untuk mengekspor data yang diseleksi.',
      );
      return;
    }
    try {
      exportMasterExcel(selectedList);
      showToast(
        'success',
        `Master Excel terseleksi berhasil diunduh (${selectedList.length} baris, 25 kolom).`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengekspor Master Excel.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !session) return;
    setDeleting(true);
    try {
      const msg = await api.deleteKaryawan(
        deleteTarget.rowNum,
        deleteTarget.Nama,
        session.username,
        session.role,
      );
      setDeleteTarget(null);
      setSelectedRowNums((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.rowNum);
        return next;
      });
      showToast('success', msg);
      await fetchAllData(session);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus karyawan.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      filters.workLocation ||
      (showSupervisorFilter && filters.supervisor) ||
      filters.jabatan ||
      filters.statusPajak ||
      filters.bpjs ||
      filters.keterangan ||
      filters.contractExpiringOnly,
  );

  if (!session) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
        <OfflineIndicator />
      </>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900 text-slate-100">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
          <CompanyLogo className="h-9 w-9 p-0.5 bg-white rounded-lg" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">Database Karyawan</p>
            <p className="text-[11px] text-teal-400 truncate">GMT Management Console</p>
          </div>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Menu Utama">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-slate-400">
            Direktori Utama
          </p>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white cursor-pointer"
          >
            <Database className="h-4 w-4 text-teal-400 shrink-0" />
            <span className="truncate">Data Karyawan</span>
          </button>

          {canAddOrEdit && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setFormModalState({open: true, mode: 'create', employee: null});
              }}
              className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 text-teal-400 shrink-0" />
              <span className="truncate">Karyawan Baru</span>
            </button>
          )}

          <p className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wide text-slate-400">
            Laporan & Ekspor
          </p>

          {canPayrollTax && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setPayrollModalOpen(true);
              }}
              className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="truncate">Laporan Pajak Payroll</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              handleExportMasterExcelAll();
            }}
            title="Export seluruh karyawan yang berada di tabel"
            className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
          >
            <FileDown className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">Export Master Excel</span>
          </button>

          {isSuperAdmin && (
            <>
              <p className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wide text-slate-400">
                Administrasi
              </p>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setDropdownModalOpen(true);
                }}
                className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
              >
                <Sliders className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate">Kelola Dropdown</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setActivityModalOpen(true);
                }}
                className="w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
              >
                <History className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate">History Activity</span>
              </button>
            </>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4 space-y-3">
        <div className="px-1">
          <p className="text-sm font-semibold text-white truncate">{session.username}</p>
          <p className="text-xs text-slate-400 truncate">
            {session.role}
            {session.supervisorAccess ? ` · ${session.supervisorAccess}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSignOutConfirmOpen(true)}
          className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (compact 56px height) */}
        <header className="h-14 border-b border-slate-200 bg-white">
          <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0 text-sm">
                <CompanyLogo className="h-7 w-7 lg:hidden" />
                <span className="font-semibold text-slate-900 whitespace-nowrap truncate">
                  PT Ganda Mady Indotama
                </span>
                <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                  /
                </span>
                <span className="hidden sm:inline text-slate-500 whitespace-nowrap truncate">
                  Data Karyawan
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                disabled={loadingData}
                onClick={() => fetchAllData(session)}
                title="Muat ulang data"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              {canAddOrEdit && (
                <button
                  type="button"
                  onClick={() =>
                    setFormModalState({open: true, mode: 'create', employee: null})
                  }
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Karyawan Baru</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          {/* Page Title & Quick Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Database Karyawan GMT
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                {session.username} · {session.role}
                {session.supervisorAccess ? ` · Akses ${session.supervisorAccess}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(pdfProgress)}
                onClick={() => handleOpenPdfOptions()}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {pdfProgress ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                ) : (
                  <Printer className="h-3.5 w-3.5 text-slate-600" />
                )}
                <span>
                  {pdfProgress
                    ? pdfProgress
                    : selectedRowNums.size > 0
                      ? `Download PDF (${selectedRowNums.size})`
                      : 'Download PDF'}
                </span>
              </button>

              {canPayrollTax && (
                <button
                  type="button"
                  onClick={() => setPayrollModalOpen(true)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" />
                  <span>Laporan Pajak Payroll</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportMasterExcelSelected}
                title="Export hanya data karyawan yang dicentang"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5 text-slate-600" />
                <span>
                  {selectedRowNums.size > 0
                    ? `Export Master Excel (${selectedRowNums.size})`
                    : 'Export Master Excel'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMutasiModalOpen(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <ArrowRightLeft className="h-3.5 w-3.5 text-teal-700" />
                <span>Riwayat Mutasi</span>
              </button>

              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => setDropdownModalOpen(true)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    <ListChecks className="h-3.5 w-3.5 text-slate-600" />
                    <span>Kelola Dropdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityModalOpen(true)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-slate-600" />
                    <span>History Activity</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {dataError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-800"
            >
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => fetchAllData(session)}
                className="self-start sm:self-auto rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* 4 KPI Cards (Super Admin & Admin only) */}
          {showKPICards && (
            <KPICards
              employees={employees}
              filters={filters}
              onSelectTotal={handleResetFilters}
              onSelectAktif={() =>
                setFilters({
                  ...INITIAL_FILTERS,
                  keterangan: 'Aktif',
                  contractExpiringOnly: false,
                })
              }
              onSelectResign={() =>
                setFilters({
                  ...INITIAL_FILTERS,
                  keterangan: 'Resign',
                  contractExpiringOnly: false,
                })
              }
              onSelectContractAlert={() =>
                setFilters({
                  ...INITIAL_FILTERS,
                  contractExpiringOnly: true,
                })
              }
            />
          )}

          {/* Search & Collapsible Filters */}
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filters={filters}
            onFiltersChange={setFilters}
            onResetFilters={handleResetFilters}
            isFilterOpen={isFilterOpen}
            onToggleFilterOpen={() => setIsFilterOpen((prev) => !prev)}
            dropdownOptions={dropdownOptions}
            employees={employees}
            showSupervisorFilter={showSupervisorFilter}
            selectedCount={selectedRowNums.size}
            onResetSelection={() => setSelectedRowNums(new Set())}
            totalFiltered={filteredEmployees.length}
            totalAll={employees.length}
          />

          {/* Master Data Table */}
          <EmployeeTable
            employees={paginatedEmployees}
            totalFiltered={filteredEmployees.length}
            currentPage={safePage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            loading={loadingData}
            role={session.role}
            selectedRowNums={selectedRowNums}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            sortConfig={sortConfig}
            onSort={handleSort}
            onDetail={(emp) => setDetailEmployee(emp)}
            onEdit={(emp) =>
              setFormModalState({open: true, mode: 'edit', employee: emp})
            }
            onDelete={(emp) => setDeleteTarget(emp)}
            onAddNew={
              canAddOrEdit
                ? () => setFormModalState({open: true, mode: 'create', employee: null})
                : undefined
            }
            onResetFilters={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </main>
      </div>

      {/* Modals */}
      <EmployeeDetailModal
        employee={detailEmployee}
        role={session.role}
        supervisorAccess={session.supervisorAccess}
        onClose={() => setDetailEmployee(null)}
        onEdit={(emp) =>
          setFormModalState({open: true, mode: 'edit', employee: emp})
        }
        onDownloadPDF={(emp) => handleOpenPdfOptions([emp])}
      />

      <EmployeeFormModal
        open={formModalState.open}
        mode={formModalState.mode}
        initialEmployee={formModalState.employee}
        existingEmployees={employees}
        dropdownOptions={dropdownOptions}
        session={session}
        onClose={() =>
          setFormModalState({open: false, mode: 'create', employee: null})
        }
        onSaved={async (msg) => {
          setFormModalState({open: false, mode: 'create', employee: null});
          showToast('success', msg);
          await fetchAllData(session);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Karyawan"
        description={
          deleteTarget
            ? `Apakah Anda yakin ingin menghapus data karyawan "${deleteTarget.Nama}" (NIP ${deleteTarget.NIP})? Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={signOutConfirmOpen}
        title="Konfirmasi Sign Out"
        description="Apakah Anda yakin ingin keluar dari GMT Management Console? Anda perlu login kembali untuk mengakses data karyawan."
        confirmLabel="Sign Out"
        cancelLabel="Batal"
        onConfirm={handleConfirmSignOut}
        onCancel={() => setSignOutConfirmOpen(false)}
      />

      <PayrollTaxModal
        open={payrollModalOpen}
        onClose={() => setPayrollModalOpen(false)}
      />

      <DropdownManagerModal
        open={dropdownModalOpen}
        options={dropdownOptions}
        username={session.username}
        onClose={() => setDropdownModalOpen(false)}
        onOptionAdded={refreshDropdownOptions}
      />

      <ActivityLogModal
        open={activityModalOpen}
        role={session.role}
        onClose={() => setActivityModalOpen(false)}
      />

      <MutasiLogsModal
        open={mutasiModalOpen}
        role={session.role}
        supervisorAccess={session.supervisorAccess}
        onClose={() => setMutasiModalOpen(false)}
      />

      <DownloadPdfOptionsModal
        open={Boolean(pdfModalTargets)}
        targets={pdfModalTargets || []}
        onClose={() => setPdfModalTargets(null)}
        onConfirm={handleConfirmDownloadPDF}
      />

      {/* PDF Progress Indicator */}
      {pdfProgress && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-800 shadow-lg"
        >
          <Loader2 className="h-4 w-4 animate-spin text-teal-700 shrink-0" />
          <span>{pdfProgress}</span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
