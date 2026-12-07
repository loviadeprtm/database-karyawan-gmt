import React from 'react';
import {AlertCircle, UserCheck, UserMinus, Users} from 'lucide-react';
import type {FilterState, Karyawan} from '../types/employee';
import {isContractExpiringOrExpired} from '../utils/helpers';

interface KPICardsProps {
  employees: Karyawan[];
  filters: FilterState;
  onSelectTotal: () => void;
  onSelectAktif: () => void;
  onSelectResign: () => void;
  onSelectContractAlert: () => void;
}

export const KPICards: React.FC<KPICardsProps> = ({
  employees,
  filters,
  onSelectTotal,
  onSelectAktif,
  onSelectResign,
  onSelectContractAlert,
}) => {
  const totalCount = employees.length;
  const aktifCount = employees.filter(
    (e) => (e.Keterangan || '').trim().toLowerCase() === 'aktif',
  ).length;
  const resignCount = employees.filter(
    (e) => (e.Keterangan || '').trim().toLowerCase() === 'resign',
  ).length;
  const contractAlertCount = employees.filter(isContractExpiringOrExpired).length;

  const isTotalActive =
    !filters.keterangan &&
    !filters.contractExpiringOnly &&
    !filters.workLocation &&
    !filters.supervisor &&
    !filters.jabatan &&
    !filters.statusPajak &&
    !filters.bpjs;
  const isAktifSelected =
    filters.keterangan.toLowerCase() === 'aktif' && !filters.contractExpiringOnly;
  const isResignSelected =
    filters.keterangan.toLowerCase() === 'resign' && !filters.contractExpiringOnly;
  const isContractSelected = filters.contractExpiringOnly;

  const cards = [
    {
      id: 'total',
      label: 'TOTAL KARYAWAN',
      sublabel: 'Reset semua filter',
      value: totalCount,
      icon: Users,
      active: isTotalActive,
      onClick: onSelectTotal,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      id: 'aktif',
      label: 'KARYAWAN AKTIF',
      sublabel: 'Filter status Aktif',
      value: aktifCount,
      icon: UserCheck,
      active: isAktifSelected,
      onClick: onSelectAktif,
      tone: 'text-emerald-700 bg-emerald-50',
    },
    {
      id: 'resign',
      label: 'KARYAWAN RESIGN',
      sublabel: 'Filter status Resign',
      value: resignCount,
      icon: UserMinus,
      active: isResignSelected,
      onClick: onSelectResign,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      id: 'contract',
      label: 'KONTRAK HABIS / DEKAT',
      sublabel: 'Habis atau <= 30 hari',
      value: contractAlertCount,
      icon: AlertCircle,
      active: isContractSelected,
      onClick: onSelectContractAlert,
      tone:
        contractAlertCount > 0 ? 'text-amber-700 bg-amber-50' : 'text-slate-700 bg-slate-100',
    },
  ];

  return (
    <section aria-label="Ringkasan Karyawan" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            className={`text-left rounded-xl border bg-white p-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer ${
              card.active
                ? 'border-teal-600 ring-1 ring-teal-600'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">{card.sublabel}</p>
          </button>
        );
      })}
    </section>
  );
};
