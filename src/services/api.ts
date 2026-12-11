import type {
  ActivityLog,
  DropdownOptions,
  DropdownType,
  EmployeeTaxMap,
  Karyawan,
  KaryawanFormData,
  MutasiLog,
  UserRole,
} from '../types/employee';

export const API_URL =
  'https://script.google.com/macros/s/AKfycbyI15h679DAC16UJ2dqOlgJC3bq45-ffCCwVTccCzD7TqAosO-3mRnco3O2sXoGS_8r/exec';

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface LoginResponse {
  success: boolean;
  username?: string;
  role?: UserRole;
  supervisorAccess?: string;
  message?: string;
}

export interface FileBase64Response {
  base64: string;
  mimeType: string;
  fileName: string;
}

async function postApi<TResponse>(
  action: string,
  params: Record<string, unknown> = {},
): Promise<TResponse> {
  const payload = {
    action,
    ...params,
  };

  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Koneksi ke server Google Apps Script ditolak (Failed to fetch). Pastikan deployment Web App Apps Script diatur ke "Anyone / Siapa saja" pada bagian Who has access.',
    );
  }

  if (!response.ok) {
    throw new Error(`Server merespons dengan status ${response.status}`);
  }

  const text = await response.text();
  try {
    return JSON.parse(text) as TResponse;
  } catch {
    throw new Error('Format respons server tidak valid.');
  }
}

function normalizeKaryawanRow(raw: Record<string, unknown>, idx: number): Karyawan {
  const str = (val: unknown) => (val === null || val === undefined ? '' : String(val));
  const rowNumVal = typeof raw.rowNum === 'number' ? raw.rowNum : Number(raw.rowNum || idx + 2);

  return {
    ...raw,
    rowNum: Number.isFinite(rowNumVal) ? rowNumVal : idx + 2,
    NIP: str(raw.NIP ?? raw.nip),
    Nama: str(raw.Nama ?? raw.Nama_Karyawan ?? raw.nama),
    NIK_KTP: str(raw.NIK_KTP ?? raw.NIK ?? raw.nik),
    Jenis_Kelamin: str(raw.Jenis_Kelamin),
    Pendidikan_Terakhir: str(raw.Pendidikan_Terakhir),
    No_Telp: str(raw.No_Telp),
    Email: str(raw.Email),
    Alamat: str(raw.Alamat),
    Jabatan: str(raw.Jabatan),
    Work_Location: str(raw.Work_Location),
    Cost_Center: str(raw.Cost_Center),
    Supervisor: str(raw.Supervisor),
    No_Kontrak: str(raw.No_Kontrak),
    Tanggal_Join: str(raw.Tanggal_Join),
    Tanggal_Awal_Kontrak: str(raw.Tanggal_Awal_Kontrak),
    Tanggal_Berakhir_Kontrak: str(raw.Tanggal_Berakhir_Kontrak),
    Status: str(raw.Status ?? raw.Status_Pajak),
    BPJS: str(raw.BPJS),
    Keterangan: str(raw.Keterangan),
    Tanggal_Resign: str(raw.Tanggal_Resign),
    Alasan_Resign: str(raw.Alasan_Resign),
    Url_Foto: str(raw.Url_Foto),
    Url_CV: str(raw.Url_CV),
    Url_KTP: str(raw.Url_KTP),
    Url_KK: str(raw.Url_KK),
    Url_Ijazah: str(raw.Url_Ijazah),
    Url_BPJS_TK: str(raw.Url_BPJS_TK),
    Url_BPJS_Kesehatan: str(raw.Url_BPJS_Kesehatan),
    Url_Doc_Resign: str(raw.Url_Doc_Resign),
  };
}

export const api = {
  async login(username: string, password: string): Promise<LoginResponse> {
    return postApi<LoginResponse>('login', {username, password});
  },

  async getKaryawanData(
    username: string,
    role: UserRole,
    supervisorAccess: string,
  ): Promise<Karyawan[]> {
    const res = await postApi<ApiResponse<Record<string, unknown>[]>>('getKaryawanData', {
      username,
      role,
      supervisorAccess,
    });
    if (!res.success) {
      throw new Error(res.message || 'Gagal memuat data karyawan.');
    }
    const rows = Array.isArray(res.data) ? res.data : [];
    return rows.map((row, idx) => normalizeKaryawanRow(row, idx));
  },

  async getDropdownOptions(): Promise<DropdownOptions> {
    const res = await postApi<ApiResponse<Partial<DropdownOptions>>>('getDropdownOptions', {});
    if (!res.success) {
      throw new Error(res.message || 'Gagal memuat opsi dropdown.');
    }
    const d = res.data || {};
    return {
      Jabatan: Array.isArray(d.Jabatan) ? d.Jabatan.map(String) : [],
      Work_Location: Array.isArray(d.Work_Location) ? d.Work_Location.map(String) : [],
      Cost_Center: Array.isArray(d.Cost_Center) ? d.Cost_Center.map(String) : [],
      Status: Array.isArray(d.Status) ? d.Status.map(String) : [],
      Supervisor: Array.isArray(d.Supervisor) ? d.Supervisor.map(String) : [],
    };
  },

  async getEmployeeTaxMap(): Promise<EmployeeTaxMap> {
    const res = await postApi<ApiResponse<EmployeeTaxMap>>('getEmployeeTaxMap', {});
    if (!res.success) {
      throw new Error(res.message || 'Gagal memuat mapping pajak karyawan.');
    }
    return res.data || {};
  },

  async createKaryawan(
    formData: KaryawanFormData,
    username: string,
    role: UserRole,
  ): Promise<string> {
    const res = await postApi<ApiResponse>('createKaryawan', {formData, username, role});
    if (!res.success) {
      throw new Error(res.message || 'Gagal menyimpan karyawan baru.');
    }
    return res.message || 'Data karyawan berhasil ditambahkan.';
  },

  async updateKaryawan(
    rowNum: number,
    formData: KaryawanFormData,
    username: string,
    role: UserRole,
  ): Promise<string> {
    const res = await postApi<ApiResponse>('updateKaryawan', {
      rowNum,
      formData,
      username,
      role,
    });
    if (!res.success) {
      throw new Error(res.message || 'Gagal memperbarui data karyawan.');
    }
    return res.message || 'Data karyawan berhasil diperbarui.';
  },

  async deleteKaryawan(
    rowNum: number,
    nama: string,
    username: string,
    role: UserRole,
  ): Promise<string> {
    const res = await postApi<ApiResponse>('deleteKaryawan', {rowNum, nama, username, role});
    if (!res.success) {
      throw new Error(res.message || 'Gagal menghapus data karyawan.');
    }
    return res.message || 'Data karyawan berhasil dihapus.';
  },

  async addNewDropdownOption(
    type: DropdownType,
    value: string,
    username: string,
  ): Promise<string> {
    const res = await postApi<ApiResponse>('addNewDropdownOption', {type, value, username});
    if (!res.success) {
      throw new Error(res.message || 'Gagal menambah opsi dropdown.');
    }
    return res.message || 'Opsi dropdown berhasil ditambahkan.';
  },

  async getFileBase64(fileUrl: string): Promise<FileBase64Response> {
    const res = await postApi<ApiResponse<FileBase64Response>>('getFileBase64', {fileUrl});
    if (!res.success || !res.data) {
      throw new Error(res.message || 'Gagal mengambil file dari Google Drive.');
    }
    return res.data;
  },

  async getActivityLogs(role: UserRole): Promise<ActivityLog[]> {
    const res = await postApi<ApiResponse<ActivityLog[]>>('getActivityLogs', {role});
    if (!res.success) {
      throw new Error(res.message || 'Gagal memuat log aktivitas.');
    }
    return Array.isArray(res.data) ? res.data : [];
  },

  async getMutasiLogs(
    role: UserRole,
    supervisorAccess: string,
    nip = '',
  ): Promise<MutasiLog[]> {
    const res = await postApi<ApiResponse<Record<string, unknown>[]>>('getMutasiLogs', {
      role,
      supervisorAccess,
      nip,
    });
    if (!res.success) {
      throw new Error(res.message || 'Gagal memuat riwayat mutasi karyawan.');
    }
    const rows = Array.isArray(res.data) ? res.data : [];
    const str = (val: unknown) => (val === null || val === undefined ? '' : String(val));
    return rows.map((raw) => ({
      timestamp: str(raw.timestamp),
      NIP: str(raw.NIP),
      Nama: str(raw.Nama),
      Jenis_Aktivitas: str(raw.Jenis_Aktivitas) || 'MUTASI',
      Tanggal_Efektif: str(raw.Tanggal_Efektif),
      Keterangan_Detail: str(raw.Keterangan_Detail),
      Lokasi_Lama: str(raw.Lokasi_Lama),
      Lokasi_Baru: str(raw.Lokasi_Baru),
      CostCenter_Lama: str(raw.CostCenter_Lama),
      CostCenter_Baru: str(raw.CostCenter_Baru),
      Jabatan_Lama: str(raw.Jabatan_Lama),
      Jabatan_Baru: str(raw.Jabatan_Baru),
      Supervisor_Lama: str(raw.Supervisor_Lama),
      Supervisor_Baru: str(raw.Supervisor_Baru),
      Diubah_Oleh: str(raw.Diubah_Oleh),
    }));
  },
};
