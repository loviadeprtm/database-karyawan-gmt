export type UserRole = 'Super Admin' | 'Admin' | 'User';

export interface UserSession {
  username: string;
  role: UserRole;
  supervisorAccess: string;
}

export interface Karyawan {
  rowNum: number;
  NIP: string;
  Nama: string;
  NIK_KTP: string;
  Jenis_Kelamin: string;
  Pendidikan_Terakhir: string;
  No_Telp: string;
  Email: string;
  Alamat: string;
  Jabatan: string;
  Work_Location: string;
  Cost_Center: string;
  Supervisor: string;
  No_Kontrak: string;
  Tanggal_Join: string;
  Tanggal_Awal_Kontrak: string;
  Tanggal_Berakhir_Kontrak: string;
  Status: string;
  BPJS: string;
  Keterangan: string;
  Tanggal_Resign: string;
  Alasan_Resign: string;
  Url_Foto: string;
  Url_CV: string;
  Url_KTP: string;
  Url_KK: string;
  Url_Ijazah: string;
  Url_BPJS_TK: string;
  Url_BPJS_Kesehatan: string;
  Url_Doc_Resign: string;
  [key: string]: string | number | undefined;
}

export interface DropdownOptions {
  Jabatan: string[];
  Work_Location: string[];
  Cost_Center: string[];
  Status: string[];
  Supervisor: string[];
}

export type DropdownType = keyof DropdownOptions;

export interface EmployeeTaxInfo {
  nik: string;
  noKontrak: string;
  statusPajak: string;
}

export type EmployeeTaxMap = Record<string, EmployeeTaxInfo>;

export interface ActivityLog {
  timestamp: string;
  username: string;
  action: string;
  detail: string;
}

export interface MutasiLog {
  timestamp: string;
  NIP: string;
  Nama: string;
  Jenis_Aktivitas?: string;
  Tanggal_Efektif?: string;
  Keterangan_Detail?: string;
  Lokasi_Lama: string;
  Lokasi_Baru: string;
  CostCenter_Lama: string;
  CostCenter_Baru: string;
  Jabatan_Lama: string;
  Jabatan_Baru: string;
  Supervisor_Lama: string;
  Supervisor_Baru: string;
  Diubah_Oleh: string;
}

export interface FilePayload {
  data: string;
  name: string;
  type: string;
}

export interface KaryawanFormData {
  NIP: string;
  Nama: string;
  NIK_KTP: string;
  Jenis_Kelamin: string;
  Pendidikan_Terakhir: string;
  No_Telp: string;
  Email: string;
  Alamat: string;
  Jabatan: string;
  Work_Location: string;
  Cost_Center: string;
  Supervisor: string;
  No_Kontrak: string;
  Tanggal_Join: string;
  Tanggal_Awal_Kontrak: string;
  Tanggal_Berakhir_Kontrak: string;
  Status: string;
  BPJS: string;
  Keterangan: string;
  Tanggal_Resign: string;
  Alasan_Resign: string;
  Url_Foto?: string;
  Url_CV?: string;
  Url_KTP?: string;
  Url_KK?: string;
  Url_Ijazah?: string;
  Url_BPJS_TK?: string;
  Url_BPJS_Kesehatan?: string;
  Url_Doc_Resign?: string;
  fileFoto?: FilePayload | null;
  fileCV?: FilePayload | null;
  fileKTP?: FilePayload | null;
  fileKK?: FilePayload | null;
  fileIjazah?: FilePayload | null;
  fileBPJSTK?: FilePayload | null;
  fileBPJSKes?: FilePayload | null;
  fileDocResign?: FilePayload | null;
}

export type PdfAttachmentKey =
  | 'Url_CV'
  | 'Url_KTP'
  | 'Url_KK'
  | 'Url_Ijazah'
  | 'Url_BPJS_TK'
  | 'Url_BPJS_Kesehatan'
  | 'Url_Doc_Resign';

export const PDF_ATTACHMENT_OPTIONS: {key: PdfAttachmentKey; label: string}[] = [
  {key: 'Url_CV', label: 'Curriculum Vitae / CV'},
  {key: 'Url_KTP', label: 'Kartu Tanda Penduduk / KTP'},
  {key: 'Url_KK', label: 'Kartu Keluarga / KK'},
  {key: 'Url_Ijazah', label: 'Ijazah Terakhir'},
  {key: 'Url_BPJS_TK', label: 'Kartu BPJS Ketenagakerjaan'},
  {key: 'Url_BPJS_Kesehatan', label: 'Kartu BPJS Kesehatan'},
  {key: 'Url_Doc_Resign', label: 'Dokumen Pendukung Resign'},
];

export interface FilterState {
  workLocation: string;
  supervisor: string;
  jabatan: string;
  statusPajak: string;
  bpjs: string;
  keterangan: string;
  contractExpiringOnly: boolean;
}

export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  key: keyof Karyawan;
  direction: SortDirection;
}

export const MASTER_EXCEL_COLUMNS: {key: keyof Karyawan; label: string}[] = [
  {key: 'NIP', label: 'NIP'},
  {key: 'Nama', label: 'Nama'},
  {key: 'NIK_KTP', label: 'NIK_KTP'},
  {key: 'Jenis_Kelamin', label: 'Jenis_Kelamin'},
  {key: 'Pendidikan_Terakhir', label: 'Pendidikan_Terakhir'},
  {key: 'No_Telp', label: 'No_Telp'},
  {key: 'Email', label: 'Email'},
  {key: 'Alamat', label: 'Alamat'},
  {key: 'Jabatan', label: 'Jabatan'},
  {key: 'Work_Location', label: 'Work_Location'},
  {key: 'Cost_Center', label: 'Cost_Center'},
  {key: 'Supervisor', label: 'Supervisor'},
  {key: 'No_Kontrak', label: 'No_Kontrak'},
  {key: 'Tanggal_Join', label: 'Tanggal_Join'},
  {key: 'Tanggal_Awal_Kontrak', label: 'Tanggal_Awal_Kontrak'},
  {key: 'Tanggal_Berakhir_Kontrak', label: 'Tanggal_Berakhir_Kontrak'},
  {key: 'Status', label: 'Status'},
  {key: 'BPJS', label: 'BPJS'},
  {key: 'Keterangan', label: 'Keterangan'},
  {key: 'Tanggal_Resign', label: 'Tanggal_Resign'},
  {key: 'Url_Foto', label: 'Url_Foto'},
  {key: 'Url_CV', label: 'Url_CV'},
  {key: 'Url_KTP', label: 'Url_KTP'},
  {key: 'Url_KK', label: 'Url_KK'},
  {key: 'Url_Ijazah', label: 'Url_Ijazah'},
];

export const BPJS_OPTIONS = [
  'non aktif',
  'aktif',
  '5 persen',
  '6 persern',
  'Ikut Pemerintah',
] as const;
export const KETERANGAN_OPTIONS = ['Aktif', 'Resign'] as const;
export const RESIGN_PRESET_REASONS = [
  'Mengundurkan Diri',
  'Habis Kontrak',
  'Pemutusan Hubungan Kerja (PHK)',
  'Indisipliner / Pelanggaran',
  'Meninggal Dunia',
] as const;
export const RESIGN_REASON_OPTIONS = [...RESIGN_PRESET_REASONS, 'Others'] as const;
export const GENDER_OPTIONS = ['Laki-laki', 'Perempuan'] as const;
export const EDUCATION_OPTIONS = ['SD', 'SMP', 'SMA/SMK', 'D1', 'D2', 'D3', 'D4/S1', 'S2', 'S3'] as const;
