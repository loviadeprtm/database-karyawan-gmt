import type {FilePayload, Karyawan} from '../types/employee';

export const COMPANY_LOGO_URL =
  'https://lh3.googleusercontent.com/d/108CW_z1mCA7_Uo1o785-batiH3amIDQ2';
export const COMPANY_LOGO_FALLBACK =
  'https://drive.google.com/thumbnail?id=108CW_z1mCA7_Uo1o785-batiH3amIDQ2&sz=w800';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function extractDriveId(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const patterns = [
    /\/d\/([a-zA-Z0-9_-]{15,})/,
    /[?&]id=([a-zA-Z0-9_-]{15,})/,
    /\/file\/d\/([a-zA-Z0-9_-]{15,})/,
    /^([a-zA-Z0-9_-]{20,})$/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

export function getDriveImageUrls(url: string | undefined | null): {
  primary: string | null;
  fallback: string | null;
} {
  if (!url || !url.trim()) {
    return {primary: null, fallback: null};
  }
  const driveId = extractDriveId(url);
  if (driveId) {
    return {
      primary: `https://lh3.googleusercontent.com/d/${driveId}`,
      fallback: `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`,
    };
  }
  return {primary: url.trim(), fallback: null};
}

export function getInitials(name: string | undefined | null): string {
  if (!name) return 'GM';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function parseFlexibleDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  if (!str || str === '-' || str.toLowerCase() === 'null') return null;

  // YYYY-MM-DD or ISO
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const d = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateDisplay(value: unknown): string {
  const date = parseFlexibleDate(value);
  if (!date) return value ? String(value) : '-';
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDateValue(value: unknown): string {
  const date = parseFlexibleDate(value);
  if (!date) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export type ContractSeverity = 'expired' | 'expiring' | 'normal' | 'none';

export interface ContractStatusInfo {
  severity: ContractSeverity;
  daysLeft: number | null;
  label: string;
}

export function getContractStatus(
  tanggalBerakhir: string | undefined,
  keterangan: string | undefined,
): ContractStatusInfo {
  const isResign = (keterangan || '').trim().toLowerCase() === 'resign';
  if (isResign) {
    return {severity: 'none', daysLeft: null, label: ''};
  }
  const endDate = parseFlexibleDate(tanggalBerakhir);
  if (!endDate) {
    return {severity: 'none', daysLeft: null, label: ''};
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(endDate);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      severity: 'expired',
      daysLeft: diffDays,
      label: `Habis ${Math.abs(diffDays)} hr lalu`,
    };
  }
  if (diffDays === 0) {
    return {
      severity: 'expired',
      daysLeft: 0,
      label: 'Berakhir hari ini',
    };
  }
  if (diffDays <= 30) {
    return {
      severity: 'expiring',
      daysLeft: diffDays,
      label: `${diffDays} hr lagi`,
    };
  }
  return {
    severity: 'normal',
    daysLeft: diffDays,
    label: '',
  };
}

export function isContractExpiringOrExpired(k: Karyawan): boolean {
  const isAktif = (k.Keterangan || '').trim().toLowerCase() === 'aktif';
  if (!isAktif) return false;
  const info = getContractStatus(k.Tanggal_Berakhir_Kontrak, k.Keterangan);
  return info.severity === 'expired' || info.severity === 'expiring';
}

export function generateUniqueNIP(existingNips: Set<string>): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `${yy}${mm}`;

  for (let attempt = 0; attempt < 1000; attempt++) {
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${prefix}${rand}`;
    if (!existingNips.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}${String(Date.now()).slice(-4)}`;
}

export function fileToPayload(file: File): Promise<FilePayload> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      reject(new Error(`Ukuran file "${file.name}" melebihi batas maksimal 10MB.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca file.'));
        return;
      }
      resolve({
        data: reader.result,
        name: file.name,
        type: file.type || 'application/octet-stream',
      });
    };
    reader.onerror = () => reject(new Error(`Gagal memproses file "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function normalizeBase64DataUrl(base64: string, mimeType: string): string {
  if (base64.startsWith('data:')) return base64;
  return `data:${mimeType || 'application/octet-stream'};base64,${base64}`;
}

export function downloadBase64File(base64: string, mimeType: string, fileName: string): void {
  const dataUrl = normalizeBase64DataUrl(base64, mimeType);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName || 'download';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export type NormalizedMutasiActivity = 'MUTASI' | 'RESIGN' | 'AKTIF KEMBALI';

export function getMutasiActivityMeta(jenis: string | undefined): {
  kind: NormalizedMutasiActivity;
  label: string;
  badgeClass: string;
  nodeClass: string;
} {
  const upper = (jenis || '').trim().toUpperCase();
  if (upper === 'RESIGN') {
    return {
      kind: 'RESIGN',
      label: 'Karyawan Resign',
      badgeClass: 'border-red-200 bg-red-50 text-red-800',
      nodeClass: 'border-red-200 bg-red-50 text-red-700',
    };
  }
  if (upper === 'AKTIF KEMBALI' || upper === 'REJOIN') {
    return {
      kind: 'AKTIF KEMBALI',
      label: 'Aktif Kembali / Rejoin',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      nodeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    };
  }
  return {
    kind: 'MUTASI',
    label: 'Pemindahan / Mutasi',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    nodeClass: 'border-amber-200 bg-amber-50 text-amber-700',
  };
}

export function getMutasiChanges(log: {
  Lokasi_Lama?: string;
  Lokasi_Baru?: string;
  CostCenter_Lama?: string;
  CostCenter_Baru?: string;
  Jabatan_Lama?: string;
  Jabatan_Baru?: string;
  Supervisor_Lama?: string;
  Supervisor_Baru?: string;
}): {label: string; oldVal: string; newVal: string}[] {
  const changes: {label: string; oldVal: string; newVal: string}[] = [];
  if (
    (log.Lokasi_Lama || '') !== (log.Lokasi_Baru || '') &&
    (log.Lokasi_Lama || log.Lokasi_Baru)
  ) {
    changes.push({
      label: 'Work Location',
      oldVal: log.Lokasi_Lama || '-',
      newVal: log.Lokasi_Baru || '-',
    });
  }
  if (
    (log.CostCenter_Lama || '') !== (log.CostCenter_Baru || '') &&
    (log.CostCenter_Lama || log.CostCenter_Baru)
  ) {
    changes.push({
      label: 'Cost Center',
      oldVal: log.CostCenter_Lama || '-',
      newVal: log.CostCenter_Baru || '-',
    });
  }
  if (
    (log.Jabatan_Lama || '') !== (log.Jabatan_Baru || '') &&
    (log.Jabatan_Lama || log.Jabatan_Baru)
  ) {
    changes.push({
      label: 'Jabatan',
      oldVal: log.Jabatan_Lama || '-',
      newVal: log.Jabatan_Baru || '-',
    });
  }
  if (
    (log.Supervisor_Lama || '') !== (log.Supervisor_Baru || '') &&
    (log.Supervisor_Lama || log.Supervisor_Baru)
  ) {
    changes.push({
      label: 'Supervisor',
      oldVal: log.Supervisor_Lama || '-',
      newVal: log.Supervisor_Baru || '-',
    });
  }
  return changes;
}
