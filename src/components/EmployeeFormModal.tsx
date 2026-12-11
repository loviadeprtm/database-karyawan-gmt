import React, {useEffect, useState} from 'react';
import {CheckCircle2, Info, Loader2, Upload, UserCheck, X} from 'lucide-react';
import {api} from '../services/api';
import {
  BPJS_OPTIONS,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  KETERANGAN_OPTIONS,
  RESIGN_PRESET_REASONS,
  RESIGN_REASON_OPTIONS,
  type DropdownOptions,
  type FilePayload,
  type Karyawan,
  type KaryawanFormData,
  type UserSession,
} from '../types/employee';
import {
  fileToPayload,
  formatDateDisplay,
  generateUniqueNIP,
  toInputDateValue,
} from '../utils/helpers';

interface EmployeeFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialEmployee: Karyawan | null;
  existingEmployees: Karyawan[];
  dropdownOptions: DropdownOptions;
  session: UserSession;
  onClose: () => void;
  onSaved: (message: string) => void;
}

type FileFieldKey =
  | 'fileFoto'
  | 'fileCV'
  | 'fileKTP'
  | 'fileKK'
  | 'fileIjazah'
  | 'fileBPJSTK'
  | 'fileBPJSKes'
  | 'fileDocResign';

const FILE_FIELDS: {
  key: FileFieldKey;
  urlKey: keyof Karyawan;
  label: string;
  accept: string;
  requiredOnCreate: boolean;
}[] = [
  {key: 'fileFoto', urlKey: 'Url_Foto', label: 'Foto Profile', accept: 'image/*', requiredOnCreate: false},
  {key: 'fileCV', urlKey: 'Url_CV', label: 'CV', accept: '.pdf,.doc,.docx,image/*', requiredOnCreate: false},
  {key: 'fileKTP', urlKey: 'Url_KTP', label: 'KTP', accept: '.pdf,image/*', requiredOnCreate: true},
  {key: 'fileKK', urlKey: 'Url_KK', label: 'KK', accept: '.pdf,image/*', requiredOnCreate: false},
  {key: 'fileIjazah', urlKey: 'Url_Ijazah', label: 'Ijazah Terakhir', accept: '.pdf,image/*', requiredOnCreate: false},
];

const BPJS_FILE_FIELDS: {
  key: FileFieldKey;
  urlKey: keyof Karyawan;
  label: string;
  accept: string;
}[] = [
  {
    key: 'fileBPJSTK',
    urlKey: 'Url_BPJS_TK',
    label: 'Upload Kartu BPJS Ketenagakerjaan',
    accept: '.pdf,.jpg,.jpeg,.png,image/*',
  },
  {
    key: 'fileBPJSKes',
    urlKey: 'Url_BPJS_Kesehatan',
    label: 'Upload Kartu BPJS Kesehatan',
    accept: '.pdf,.jpg,.jpeg,.png,image/*',
  },
];

const PRESET_REASON_SET = new Set<string>(RESIGN_PRESET_REASONS);

function uniqueWithCurrent(options: string[], currentValue: string): string[] {
  const set = new Set(options.map((o) => o.trim()).filter(Boolean));
  if (currentValue.trim()) {
    set.add(currentValue.trim());
  }
  return Array.from(set);
}

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  open,
  mode,
  initialEmployee,
  existingEmployees,
  dropdownOptions,
  session,
  onClose,
  onSaved,
}) => {
  const [formData, setFormData] = useState<KaryawanFormData>({
    NIP: '',
    Nama: '',
    NIK_KTP: '',
    Jenis_Kelamin: 'Laki-laki',
    Pendidikan_Terakhir: 'SMA/SMK',
    No_Telp: '',
    Email: '',
    Alamat: '',
    Jabatan: '',
    Work_Location: '',
    Cost_Center: '',
    Supervisor: '',
    No_Kontrak: '',
    Tanggal_Join: '',
    Tanggal_Awal_Kontrak: '',
    Tanggal_Berakhir_Kontrak: '',
    Status: '',
    BPJS: 'non aktif',
    Keterangan: 'Aktif',
    Tanggal_Resign: '',
    Alasan_Resign: '',
    fileFoto: null,
    fileCV: null,
    fileKTP: null,
    fileKK: null,
    fileIjazah: null,
    fileBPJSTK: null,
    fileBPJSKes: null,
    fileDocResign: null,
  });

  const [resignReasonSelect, setResignReasonSelect] = useState<string>('');
  const [customResignReason, setCustomResignReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isSuperAdmin = session.role === 'Super Admin';
  const initialKeterangan =
    mode === 'edit' && initialEmployee
      ? (initialEmployee.Keterangan || '').trim()
      : '';
  const initialTanggalResign =
    mode === 'edit' && initialEmployee
      ? formatDateDisplay(initialEmployee.Tanggal_Resign)
      : '-';
  const isResign = formData.Keterangan === 'Resign';
  const isRejoin =
    mode === 'edit' &&
    initialKeterangan.toLowerCase() === 'resign' &&
    formData.Keterangan === 'Aktif';

  useEffect(() => {
    if (!open) return;
    setError('');

    if (mode === 'edit' && initialEmployee) {
      const existingAlasan = (initialEmployee.Alasan_Resign || '').trim();
      const isPreset = existingAlasan !== '' && PRESET_REASON_SET.has(existingAlasan);
      if (existingAlasan) {
        if (isPreset) {
          setResignReasonSelect(existingAlasan);
          setCustomResignReason('');
        } else {
          setResignReasonSelect('Others');
          setCustomResignReason(existingAlasan);
        }
      } else {
        setResignReasonSelect('');
        setCustomResignReason('');
      }

      setFormData({
        NIP: initialEmployee.NIP || '',
        Nama: initialEmployee.Nama || '',
        NIK_KTP: initialEmployee.NIK_KTP || '',
        Jenis_Kelamin: initialEmployee.Jenis_Kelamin || 'Laki-laki',
        Pendidikan_Terakhir: initialEmployee.Pendidikan_Terakhir || 'SMA/SMK',
        No_Telp: initialEmployee.No_Telp || '',
        Email: initialEmployee.Email || '',
        Alamat: initialEmployee.Alamat || '',
        Jabatan: initialEmployee.Jabatan || '',
        Work_Location: initialEmployee.Work_Location || '',
        Cost_Center: initialEmployee.Cost_Center || '',
        Supervisor: initialEmployee.Supervisor || '',
        No_Kontrak: initialEmployee.No_Kontrak || '',
        Tanggal_Join: toInputDateValue(initialEmployee.Tanggal_Join),
        Tanggal_Awal_Kontrak: toInputDateValue(initialEmployee.Tanggal_Awal_Kontrak),
        Tanggal_Berakhir_Kontrak: toInputDateValue(
          initialEmployee.Tanggal_Berakhir_Kontrak,
        ),
        Status: initialEmployee.Status || '',
        BPJS: initialEmployee.BPJS || 'non aktif',
        Keterangan: initialEmployee.Keterangan || 'Aktif',
        Tanggal_Resign: toInputDateValue(initialEmployee.Tanggal_Resign),
        Alasan_Resign: existingAlasan,
        Url_Foto: initialEmployee.Url_Foto || '',
        Url_CV: initialEmployee.Url_CV || '',
        Url_KTP: initialEmployee.Url_KTP || '',
        Url_KK: initialEmployee.Url_KK || '',
        Url_Ijazah: initialEmployee.Url_Ijazah || '',
        Url_BPJS_TK: initialEmployee.Url_BPJS_TK || '',
        Url_BPJS_Kesehatan: initialEmployee.Url_BPJS_Kesehatan || '',
        Url_Doc_Resign: initialEmployee.Url_Doc_Resign || '',
        fileFoto: null,
        fileCV: null,
        fileKTP: null,
        fileKK: null,
        fileIjazah: null,
        fileBPJSTK: null,
        fileBPJSKes: null,
        fileDocResign: null,
      });
    } else {
      const existingNips = new Set(existingEmployees.map((e) => (e.NIP || '').trim()));
      const newNip = generateUniqueNIP(existingNips);
      const defaultSpv =
        session.role === 'User' && session.supervisorAccess
          ? session.supervisorAccess
          : dropdownOptions.Supervisor[0] || '';

      setResignReasonSelect('');
      setCustomResignReason('');
      setFormData({
        NIP: newNip,
        Nama: '',
        NIK_KTP: '',
        Jenis_Kelamin: 'Laki-laki',
        Pendidikan_Terakhir: 'SMA/SMK',
        No_Telp: '',
        Email: '',
        Alamat: '',
        Jabatan: dropdownOptions.Jabatan[0] || '',
        Work_Location: dropdownOptions.Work_Location[0] || '',
        Cost_Center: dropdownOptions.Cost_Center[0] || '',
        Supervisor: defaultSpv,
        No_Kontrak: '',
        Tanggal_Join: '',
        Tanggal_Awal_Kontrak: '',
        Tanggal_Berakhir_Kontrak: '',
        Status: dropdownOptions.Status[0] || '',
        BPJS: 'non aktif',
        Keterangan: 'Aktif',
        Tanggal_Resign: '',
        Alasan_Resign: '',
        fileFoto: null,
        fileCV: null,
        fileKTP: null,
        fileKK: null,
        fileIjazah: null,
        fileBPJSTK: null,
        fileBPJSKes: null,
        fileDocResign: null,
      });
    }
  }, [open, mode, initialEmployee, existingEmployees, dropdownOptions, session]);

  if (!open) return null;

  const handleFieldChange = (field: keyof KaryawanFormData, value: string) => {
    if (field === 'Keterangan') {
      if (value === 'Aktif') {
        setResignReasonSelect('');
        setCustomResignReason('');
        const wasInitiallyResign =
          mode === 'edit' && initialKeterangan.toLowerCase() === 'resign';
        setFormData((prev) => ({
          ...prev,
          Keterangan: 'Aktif',
          Tanggal_Join: wasInitiallyResign
            ? toInputDateValue(new Date())
            : prev.Tanggal_Join,
          Tanggal_Resign: '',
          Alasan_Resign: '',
          fileDocResign: null,
        }));
        return;
      }

      if (
        value === 'Resign' &&
        mode === 'edit' &&
        initialEmployee &&
        initialKeterangan.toLowerCase() === 'resign'
      ) {
        const existingAlasan = (initialEmployee.Alasan_Resign || '').trim();
        if (existingAlasan) {
          if (PRESET_REASON_SET.has(existingAlasan)) {
            setResignReasonSelect(existingAlasan);
            setCustomResignReason('');
          } else {
            setResignReasonSelect('Others');
            setCustomResignReason(existingAlasan);
          }
        }
        setFormData((prev) => ({
          ...prev,
          Keterangan: 'Resign',
          Tanggal_Join: toInputDateValue(initialEmployee.Tanggal_Join),
          Tanggal_Resign: toInputDateValue(initialEmployee.Tanggal_Resign),
          Alasan_Resign: existingAlasan,
        }));
        return;
      }
    }
    setFormData((prev) => ({...prev, [field]: value}));
  };

  const handleFileChange = async (field: FileFieldKey, file: File | null) => {
    setError('');
    if (!file) {
      setFormData((prev) => ({...prev, [field]: null}));
      return;
    }
    try {
      const payload: FilePayload = await fileToPayload(file);
      setFormData((prev) => ({...prev, [field]: payload}));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.Nama.trim()) {
      setError('Nama karyawan wajib diisi.');
      return;
    }
    if (!formData.NIK_KTP.trim()) {
      setError('NIK KTP wajib diisi.');
      return;
    }
    if (!formData.Jabatan || !formData.Work_Location || !formData.Supervisor) {
      setError('Jabatan, Work Location, dan Supervisor wajib dipilih.');
      return;
    }
    if (!formData.Tanggal_Join) {
      setError(
        isRejoin
          ? 'Tanggal Join / Aktif Kembali Terbaru wajib diisi.'
          : 'Tanggal Join wajib diisi.',
      );
      return;
    }

    let resolvedAlasanResign = '';
    if (formData.Keterangan === 'Resign') {
      if (!formData.Tanggal_Resign) {
        setError('Tanggal Resign wajib diisi ketika Keterangan bernilai Resign.');
        return;
      }
      if (!resignReasonSelect) {
        setError('Alasan Resign wajib dipilih.');
        return;
      }
      if (resignReasonSelect === 'Others') {
        if (!customResignReason.trim()) {
          setError('Tuliskan Alasan Resign wajib diisi ketika memilih Others.');
          return;
        }
        resolvedAlasanResign = customResignReason.trim();
      } else {
        resolvedAlasanResign = resignReasonSelect;
      }
    }

    if (mode === 'create') {
      const missingFiles = FILE_FIELDS.filter(
        (f) => f.requiredOnCreate && !formData[f.key],
      ).map((f) => f.label);
      if (missingFiles.length > 0) {
        setError(
          `Pada tambah karyawan baru, berkas wajib diunggah: ${missingFiles.join(', ')}.`,
        );
        return;
      }
    }

    const payloadToSend: KaryawanFormData = {
      ...formData,
      Tanggal_Resign:
        !isRejoin && formData.Keterangan === 'Resign' ? formData.Tanggal_Resign : '',
      Alasan_Resign:
        !isRejoin && formData.Keterangan === 'Resign' ? resolvedAlasanResign : '',
      fileDocResign:
        !isRejoin && formData.Keterangan === 'Resign' ? formData.fileDocResign : null,
      fileBPJSTK: isSuperAdmin ? formData.fileBPJSTK : null,
      fileBPJSKes: isSuperAdmin ? formData.fileBPJSKes : null,
    };

    setSubmitting(true);
    try {
      if (mode === 'create') {
        const msg = await api.createKaryawan(
          payloadToSend,
          session.username,
          session.role,
        );
        onSaved(msg);
      } else if (initialEmployee) {
        const msg = await api.updateKaryawan(
          initialEmployee.rowNum,
          payloadToSend,
          session.username,
          session.role,
        );
        onSaved(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data karyawan.');
    } finally {
      setSubmitting(false);
    }
  };

  const jabatanList = uniqueWithCurrent(dropdownOptions.Jabatan, formData.Jabatan);
  const locationList = uniqueWithCurrent(
    dropdownOptions.Work_Location,
    formData.Work_Location,
  );
  const costCenterList = uniqueWithCurrent(
    dropdownOptions.Cost_Center,
    formData.Cost_Center,
  );
  const statusList = uniqueWithCurrent(dropdownOptions.Status, formData.Status);
  const supervisorList = uniqueWithCurrent(
    session.role === 'User' && session.supervisorAccess
      ? [session.supervisorAccess, ...dropdownOptions.Supervisor]
      : dropdownOptions.Supervisor,
    formData.Supervisor,
  );
  const bpjsList = uniqueWithCurrent([...BPJS_OPTIONS], formData.BPJS);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="my-auto w-full max-w-4xl rounded-xl border border-slate-200 bg-white overflow-hidden max-h-[92vh] flex flex-col">
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4 sm:px-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {mode === 'create' ? 'Tambah Karyawan Baru' : `Edit Data — ${formData.Nama}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'create'
                ? 'NIP 8 digit dibuat otomatis. Lengkapi data wajib dan unggah berkas dokumen (maks. 10MB/file).'
                : 'Perbarui informasi karyawan. Unggah file hanya jika ingin mengganti berkas lama.'}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {/* Bagian 1: Identitas & Kontak */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
              01. Identitas & Kontak Karyawan
            </h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIP (Otomatis)
                </label>
                <input
                  type="text"
                  readOnly
                  value={formData.NIP}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-sm font-semibold text-slate-700 tabular-nums cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.Nama}
                  onChange={(e) => handleFieldChange('Nama', e.target.value)}
                  placeholder="Nama lengkap sesuai KTP"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIK KTP <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.NIK_KTP}
                  onChange={(e) => handleFieldChange('NIK_KTP', e.target.value)}
                  placeholder="16 digit NIK KTP"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={formData.Jenis_Kelamin}
                  onChange={(e) => handleFieldChange('Jenis_Kelamin', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pendidikan Terakhir
                </label>
                <select
                  value={formData.Pendidikan_Terakhir}
                  onChange={(e) =>
                    handleFieldChange('Pendidikan_Terakhir', e.target.value)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {uniqueWithCurrent(
                    [...EDUCATION_OPTIONS],
                    formData.Pendidikan_Terakhir,
                  ).map((edu) => (
                    <option key={edu} value={edu}>
                      {edu}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  No. Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  value={formData.No_Telp}
                  onChange={(e) => handleFieldChange('No_Telp', e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.Email}
                  onChange={(e) => handleFieldChange('Email', e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  value={formData.Alamat}
                  onChange={(e) => handleFieldChange('Alamat', e.target.value)}
                  placeholder="Alamat domisili atau sesuai KTP"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bagian 2: Kepegawaian & Kontrak */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
              02. Kepegawaian & Kontrak
            </h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jabatan <span className="text-red-600">*</span>
                </label>
                <select
                  required
                  value={formData.Jabatan}
                  onChange={(e) => handleFieldChange('Jabatan', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Pilih Jabatan</option>
                  {jabatanList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Work Location <span className="text-red-600">*</span>
                </label>
                <select
                  required
                  value={formData.Work_Location}
                  onChange={(e) => handleFieldChange('Work_Location', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Pilih Work Location</option>
                  {locationList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cost Center
                </label>
                <select
                  value={formData.Cost_Center}
                  onChange={(e) => handleFieldChange('Cost_Center', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Pilih Cost Center</option>
                  {costCenterList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Supervisor <span className="text-red-600">*</span>
                </label>
                <select
                  required
                  value={formData.Supervisor}
                  onChange={(e) => handleFieldChange('Supervisor', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Pilih Supervisor</option>
                  {supervisorList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Kontrak
                </label>
                <input
                  type="text"
                  value={formData.No_Kontrak}
                  onChange={(e) => handleFieldChange('No_Kontrak', e.target.value)}
                  placeholder="Nomor surat kontrak"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Join <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.Tanggal_Join}
                  onChange={(e) => handleFieldChange('Tanggal_Join', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Awal Kontrak
                </label>
                <input
                  type="date"
                  value={formData.Tanggal_Awal_Kontrak}
                  onChange={(e) =>
                    handleFieldChange('Tanggal_Awal_Kontrak', e.target.value)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Berakhir Kontrak
                </label>
                <input
                  type="date"
                  value={formData.Tanggal_Berakhir_Kontrak}
                  onChange={(e) =>
                    handleFieldChange('Tanggal_Berakhir_Kontrak', e.target.value)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Pajak
                </label>
                <select
                  value={formData.Status}
                  onChange={(e) => handleFieldChange('Status', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="">Pilih Status Pajak</option>
                  {statusList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  BPJS
                </label>
                <select
                  value={formData.BPJS}
                  onChange={(e) => handleFieldChange('BPJS', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {bpjsList.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan
                </label>
                <select
                  value={formData.Keterangan}
                  onChange={(e) => handleFieldChange('Keterangan', e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {KETERANGAN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Panel Khusus Aktivasi Kembali / Rejoin (Resign -> Aktif) */}
            {isRejoin && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <UserCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                      Aktivasi Kembali Karyawan (Rejoin)
                    </h4>
                    <p className="text-xs text-emerald-800 mt-1">
                      Tanggal Resign Sebelumnya:{' '}
                      <strong className="font-mono tabular-nums">
                        {initialTanggalResign}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-emerald-950 mb-1">
                      Tanggal Join / Aktif Kembali Terbaru{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="date"
                      required={isRejoin}
                      value={formData.Tanggal_Join}
                      onChange={(e) => handleFieldChange('Tanggal_Join', e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-emerald-200/80 bg-white/80 px-3 py-2.5 text-xs text-emerald-900">
                  <Info className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Pastikan juga memperbarui No. Kontrak, Periode Kontrak, dan
                    Penempatan terbaru di bawah jika ada perubahan.
                  </span>
                </div>
              </div>
            )}

            {/* Panel Khusus Resign */}
            {isResign && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-4 space-y-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-red-800">
                    Detail Pengunduran Diri / Resign
                  </h4>
                  <p className="text-xs text-red-700/90 mt-0.5">
                    Lengkapi tanggal resign, alasan resign, dan unggah dokumen pendukung bila ada.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-red-900 mb-1">
                      Tanggal Resign <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="date"
                      required={isResign}
                      value={formData.Tanggal_Resign}
                      onChange={(e) => handleFieldChange('Tanggal_Resign', e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-red-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-red-900 mb-1">
                      Alasan Resign <span className="text-red-600">*</span>
                    </label>
                    <select
                      required={isResign}
                      value={resignReasonSelect}
                      onChange={(e) => {
                        const val = e.target.value;
                        setResignReasonSelect(val);
                        if (val !== 'Others') {
                          setCustomResignReason('');
                          handleFieldChange('Alasan_Resign', val);
                        } else {
                          handleFieldChange('Alasan_Resign', customResignReason);
                        }
                      }}
                      className="w-full min-h-[40px] rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none"
                    >
                      <option value="">Pilih Alasan Resign</option>
                      {RESIGN_REASON_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {resignReasonSelect === 'Others' && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-red-900 mb-1">
                        Tuliskan Alasan Resign <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customResignReason}
                        onChange={(e) => {
                          setCustomResignReason(e.target.value);
                          handleFieldChange('Alasan_Resign', e.target.value);
                        }}
                        placeholder="Tuliskan alasan resign secara spesifik..."
                        className="w-full min-h-[40px] rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs font-medium text-red-900">
                        Upload Dokumen Pendukung Resign (.pdf/.jpg/.png, Max 10MB)
                      </label>
                      {mode === 'edit' &&
                        initialEmployee?.Url_Doc_Resign &&
                        !formData.fileDocResign && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Ada</span>
                          </span>
                        )}
                    </div>
                    <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-red-300 bg-white px-3 py-2 text-xs font-medium text-red-800 hover:border-red-500 transition-colors">
                      <Upload className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {formData.fileDocResign
                          ? formData.fileDocResign.name
                          : mode === 'edit' && initialEmployee?.Url_Doc_Resign
                            ? 'Ganti dokumen pendukung resign...'
                            : 'Pilih Dokumen Pendukung Resign'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleFileChange('fileDocResign', e.target.files?.[0] || null)
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bagian 3: Upload Berkas */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
              03. Unggah Berkas Dokumen (Maks. 10MB per file)
            </h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FILE_FIELDS.map((field) => {
                const selectedFile = formData[field.key];
                const existingUrl =
                  mode === 'edit' && initialEmployee
                    ? String(initialEmployee[field.urlKey] || '')
                    : '';

                return (
                  <div
                    key={field.key}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label className="text-xs font-semibold text-slate-800">
                        {field.label}{' '}
                        {mode === 'create' && field.requiredOnCreate && (
                          <span className="text-red-600">*</span>
                        )}
                      </label>
                      {existingUrl && !selectedFile && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Ada</span>
                        </span>
                      )}
                    </div>

                    <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors">
                      <Upload className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {selectedFile
                          ? selectedFile.name
                          : mode === 'edit' && existingUrl
                            ? 'Ganti berkas...'
                            : `Pilih ${field.label}`}
                      </span>
                      <input
                        type="file"
                        accept={field.accept}
                        className="sr-only"
                        onChange={(e) =>
                          handleFileChange(field.key, e.target.files?.[0] || null)
                        }
                      />
                    </label>
                  </div>
                );
              })}

              {/* Kartu BPJS TK & BPJS Kesehatan (Khusus Super Admin) */}
              {isSuperAdmin &&
                BPJS_FILE_FIELDS.map((field) => {
                  const selectedFile = formData[field.key];
                  const existingUrl =
                    mode === 'edit' && initialEmployee
                      ? String(initialEmployee[field.urlKey] || '')
                      : '';

                  return (
                    <div
                      key={field.key}
                      className="rounded-lg border border-teal-200 bg-teal-50/40 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label className="text-xs font-semibold text-slate-800">
                          {field.label}
                        </label>
                        {existingUrl && !selectedFile && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Ada</span>
                          </span>
                        )}
                      </div>

                      <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-teal-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors">
                        <Upload className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {selectedFile
                            ? selectedFile.name
                            : mode === 'edit' && existingUrl
                              ? 'Ganti berkas...'
                              : 'Pilih Berkas'}
                        </span>
                        <input
                          type="file"
                          accept={field.accept}
                          className="sr-only"
                          onChange={(e) =>
                            handleFileChange(field.key, e.target.files?.[0] || null)
                          }
                        />
                      </label>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? 'Menyimpan...'
                  : mode === 'create'
                    ? 'Simpan Karyawan'
                    : 'Simpan Perubahan'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
