import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  Pencil,
  Printer,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import {api} from '../services/api';
import type {Karyawan, MutasiLog, UserRole} from '../types/employee';
import {
  downloadBase64File,
  formatDateDisplay,
  getContractStatus,
  getDriveImageUrls,
  getMutasiActivityMeta,
  getMutasiChanges,
  normalizeBase64DataUrl,
} from '../utils/helpers';
import {EmployeeAvatar} from './CommonUI';

interface EmployeeDetailModalProps {
  employee: Karyawan | null;
  role: UserRole;
  supervisorAccess: string;
  onClose: () => void;
  onEdit: (employee: Karyawan) => void;
  onDownloadPDF: (employee: Karyawan) => void;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  role,
  supervisorAccess,
  onClose,
  onEdit,
  onDownloadPDF,
}) => {
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [photoBase64Url, setPhotoBase64Url] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');
  const [mutasiLogs, setMutasiLogs] = useState<MutasiLog[]>([]);
  const [loadingMutasi, setLoadingMutasi] = useState(false);
  const [mutasiError, setMutasiError] = useState('');

  useEffect(() => {
    if (!employee) return;
    let active = true;
    setMutasiLogs([]);
    setMutasiError('');
    setLoadingMutasi(true);

    api
      .getMutasiLogs(role, supervisorAccess, employee.NIP)
      .then((logs) => {
        if (!active) return;
        setMutasiLogs(logs);
      })
      .catch((err) => {
        if (!active) return;
        setMutasiError(
          err instanceof Error ? err.message : 'Gagal memuat riwayat mutasi karyawan.',
        );
      })
      .finally(() => {
        if (active) setLoadingMutasi(false);
      });

    return () => {
      active = false;
    };
  }, [employee, role, supervisorAccess]);

  if (!employee) return null;

  const canEdit = role === 'Super Admin' || role === 'User';
  const contractInfo = getContractStatus(
    employee.Tanggal_Berakhir_Kontrak,
    employee.Keterangan,
  );
  const {primary: drivePhotoPrimary, fallback: drivePhotoFallback} = getDriveImageUrls(
    employee.Url_Foto,
  );

  const handleDownloadDriveFile = async (
    fileUrl: string,
    key: string,
    defaultName: string,
  ) => {
    if (!fileUrl) return;
    setDownloadError('');
    setDownloadingKey(key);
    try {
      const res = await api.getFileBase64(fileUrl);
      downloadBase64File(res.base64, res.mimeType, res.fileName || defaultName);
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunduh berkas dari Google Drive.',
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleOpenPhotoPreview = async () => {
    setPhotoPreviewOpen(true);
    setPhotoBase64Url(null);
    if (employee.Url_Foto) {
      try {
        const res = await api.getFileBase64(employee.Url_Foto);
        setPhotoBase64Url(normalizeBase64DataUrl(res.base64, res.mimeType));
      } catch {
        // Fallback silently to direct Drive URL inside preview
      }
    }
  };

  const documents: {key: string; label: string; url: string; defaultName: string}[] = [
    {
      key: 'foto',
      label: 'Foto Profile / ID Card',
      url: employee.Url_Foto,
      defaultName: `Foto_${employee.NIP}_${employee.Nama}.jpg`,
    },
    {
      key: 'cv',
      label: 'Curriculum Vitae (CV)',
      url: employee.Url_CV,
      defaultName: `CV_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'ktp',
      label: 'Kartu Tanda Penduduk (KTP)',
      url: employee.Url_KTP,
      defaultName: `KTP_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'kk',
      label: 'Kartu Keluarga (KK)',
      url: employee.Url_KK,
      defaultName: `KK_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'ijazah',
      label: 'Ijazah Terakhir',
      url: employee.Url_Ijazah,
      defaultName: `Ijazah_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'bpjs_tk',
      label: 'Kartu BPJS Ketenagakerjaan',
      url: employee.Url_BPJS_TK,
      defaultName: `BPJS_TK_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'bpjs_kes',
      label: 'Kartu BPJS Kesehatan',
      url: employee.Url_BPJS_Kesehatan,
      defaultName: `BPJS_Kesehatan_${employee.NIP}_${employee.Nama}.pdf`,
    },
    {
      key: 'doc_resign',
      label: 'Dokumen Pendukung Resign',
      url: employee.Url_Doc_Resign,
      defaultName: `Dokumen_Resign_${employee.NIP}_${employee.Nama}.pdf`,
    },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        <div className="my-auto w-full max-w-4xl rounded-xl border border-slate-200 bg-white overflow-hidden max-h-[92vh] flex flex-col">
          {/* Header Profile */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="relative group shrink-0">
                <EmployeeAvatar
                  url={employee.Url_Foto}
                  name={employee.Nama}
                  sizeClass="h-16 w-16 sm:h-20 sm:w-20"
                  textClass="text-lg"
                  onClick={employee.Url_Foto ? handleOpenPhotoPreview : undefined}
                />
                {employee.Url_Foto && (
                  <button
                    type="button"
                    onClick={handleOpenPhotoPreview}
                    className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 cursor-pointer"
                    title="Perbesar Foto ID Card"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                    {employee.Nama}
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                      (employee.Keterangan || '').toLowerCase() === 'resign'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {employee.Keterangan || '-'}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    NIP {employee.NIP}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{employee.Jabatan || '-'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{employee.Work_Location || '-'}</span>
                </div>

                {employee.Url_Foto && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPhotoPreview}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Maximize2 className="h-3 w-3" />
                      <span>Preview Foto</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingKey === 'header-foto'}
                      onClick={() =>
                        handleDownloadDriveFile(
                          employee.Url_Foto,
                          'header-foto',
                          `IDCard_${employee.NIP}_${employee.Nama}.jpg`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-50 cursor-pointer"
                    >
                      {downloadingKey === 'header-foto' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      <span>Download Foto ID Card</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="self-end sm:self-start rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Tutup detail karyawan"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {downloadError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {downloadError}
              </div>
            )}

            {(contractInfo.severity === 'expired' ||
              contractInfo.severity === 'expiring') && (
              <div
                className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium ${
                  contractInfo.severity === 'expired'
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {contractInfo.severity === 'expired' ? (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0" />
                )}
                <span>
                  Perhatian Kontrak: Tanggal berakhir kontrak{' '}
                  <strong>{formatDateDisplay(employee.Tanggal_Berakhir_Kontrak)}</strong> (
                  {contractInfo.label}).
                </span>
              </div>
            )}

            {/* Section 1: Data Pribadi & Kontak */}
            <section>
              <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
                01. Data Pribadi & Kontak
              </h3>
              <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">NIK KTP</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {employee.NIK_KTP || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Jenis Kelamin</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Jenis_Kelamin || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Pendidikan Terakhir</dt>
                  <dd className="mt-0.5 text-slate-900">
                    {employee.Pendidikan_Terakhir || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">No. Telepon</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {employee.No_Telp || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Email</dt>
                  <dd className="mt-0.5 text-slate-900 break-all">
                    {employee.Email || '-'}
                  </dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs font-medium text-slate-500">Alamat Lengkap</dt>
                  <dd className="mt-0.5 text-slate-900 leading-relaxed">
                    {employee.Alamat || '-'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Section 2: Kepegawaian & Kontrak */}
            <section>
              <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
                02. Kepegawaian & Kontrak
              </h3>
              <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Jabatan</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Jabatan || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Work Location</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Work_Location || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Cost Center</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Cost_Center || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Supervisor</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Supervisor || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Nomor Kontrak</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {employee.No_Kontrak || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Tanggal Join</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {formatDateDisplay(employee.Tanggal_Join)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Awal Kontrak</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {formatDateDisplay(employee.Tanggal_Awal_Kontrak)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Berakhir Kontrak</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {formatDateDisplay(employee.Tanggal_Berakhir_Kontrak)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Status Pajak</dt>
                  <dd className="mt-0.5 text-slate-900 font-medium">
                    {employee.Status || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">BPJS</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.BPJS || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Keterangan</dt>
                  <dd className="mt-0.5 text-slate-900">{employee.Keterangan || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Tanggal Resign</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                    {formatDateDisplay(employee.Tanggal_Resign)}
                  </dd>
                </div>
                {employee.Alasan_Resign && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <dt className="text-xs font-medium text-slate-500">Alasan Resign</dt>
                    <dd className="mt-0.5 inline-block rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800">
                      {employee.Alasan_Resign}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Section 3: Berkas Dokumen */}
            <section>
              <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200">
                03. Berkas Dokumen
              </h3>
              <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
                {documents.map((doc) => {
                  const hasFile = Boolean(doc.url && doc.url.trim());
                  return (
                    <div
                      key={doc.key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {doc.label}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                            {hasFile ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                <span className="text-emerald-700 font-medium">
                                  Berkas Tersedia
                                </span>
                              </>
                            ) : (
                              <span>Belum diunggah</span>
                            )}
                          </p>
                        </div>
                      </div>

                      {hasFile && (
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <span>Buka Berkas</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={downloadingKey === doc.key}
                            onClick={() =>
                              handleDownloadDriveFile(doc.url, doc.key, doc.defaultName)
                            }
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {downloadingKey === doc.key ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            <span>Unduh</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 4: Riwayat Perpindahan & Status */}
            <section>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  04. Riwayat Perpindahan & Status
                </h3>
                {!loadingMutasi && mutasiLogs.length > 0 && (
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {mutasiLogs.length} catatan
                  </span>
                )}
              </div>

              <div className="mt-3">
                {loadingMutasi ? (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-5 text-xs text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                    <span>Memuat riwayat perpindahan & status karyawan...</span>
                  </div>
                ) : mutasiError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {mutasiError}
                  </div>
                ) : mutasiLogs.length === 0 ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-5 text-xs text-slate-500 text-center">
                    Belum ada riwayat perpindahan atau perubahan status tercatat untuk karyawan ini.
                  </div>
                ) : (
                  <ol className="relative border-l border-slate-200 ml-2.5 space-y-4 pl-5">
                    {mutasiLogs.map((log, idx) => {
                      const meta = getMutasiActivityMeta(log.Jenis_Aktivitas);
                      const changes = getMutasiChanges(log);
                      const hasEfektif = Boolean(
                        log.Tanggal_Efektif && log.Tanggal_Efektif.trim(),
                      );
                      const hasDetail = Boolean(
                        log.Keterangan_Detail && log.Keterangan_Detail.trim(),
                      );

                      const NodeIcon =
                        meta.kind === 'RESIGN'
                          ? UserMinus
                          : meta.kind === 'AKTIF KEMBALI'
                            ? UserPlus
                            : ArrowRightLeft;

                      return (
                        <li key={`${log.timestamp}-${idx}`} className="relative">
                          <span
                            className={`absolute -left-[27px] top-1 flex h-5 w-5 items-center justify-center rounded-full border ${meta.nodeClass}`}
                          >
                            <NodeIcon className="h-2.5 w-2.5" />
                          </span>

                          <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                                >
                                  {meta.label}
                                </span>
                                {hasEfektif && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                                    <Calendar className="h-3 w-3 text-slate-400" />
                                    <span>Efektif: {formatDateDisplay(log.Tanggal_Efektif)}</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                <span className="font-mono font-medium text-slate-600 tabular-nums">
                                  {log.timestamp || '-'}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <UserCheck className="h-3 w-3 text-slate-400" />
                                  <span>Oleh:</span>
                                  <strong className="font-medium text-slate-800">
                                    {log.Diubah_Oleh || '-'}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            {hasDetail && (
                              <p className="rounded-md border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-700 leading-relaxed">
                                {log.Keterangan_Detail}
                              </p>
                            )}

                            {changes.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {changes.map((c) => (
                                  <div
                                    key={c.label}
                                    className="rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs"
                                  >
                                    <p className="text-[11px] font-medium text-slate-500">
                                      {c.label}
                                    </p>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium">
                                      <span className="text-slate-600 line-through decoration-slate-400">
                                        {c.oldVal}
                                      </span>
                                      <ArrowRight className="h-3 w-3 text-teal-700 shrink-0" />
                                      <span className="text-teal-800 font-semibold">
                                        {c.newVal}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              !hasDetail && (
                                <p className="text-xs text-slate-500">
                                  Aktivitas tercatat tanpa perubahan kolom penempatan.
                                </p>
                              )
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </section>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onDownloadPDF(employee)}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4 text-slate-600" />
              <span>Cetak PDF Profil</span>
            </button>

            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(employee);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit Data</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-size Photo Lightbox */}
      {photoPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-white">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{employee.Nama}</p>
                <p className="text-xs font-mono text-slate-400">NIP {employee.NIP}</p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreviewOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Tutup preview foto"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-slate-950 p-4 min-h-[320px] max-h-[70vh]">
              {photoBase64Url || drivePhotoPrimary ? (
                <img
                  src={photoBase64Url || drivePhotoPrimary || ''}
                  alt={`ID Card ${employee.Nama}`}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (drivePhotoFallback && img.src !== drivePhotoFallback) {
                      img.src = drivePhotoFallback;
                    }
                  }}
                  className="max-h-[60vh] w-auto rounded-lg object-contain"
                />
              ) : (
                <p className="text-xs text-slate-400">Foto tidak tersedia.</p>
              )}
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-800 px-4 py-3">
              <button
                type="button"
                disabled={downloadingKey === 'lightbox-foto'}
                onClick={() =>
                  handleDownloadDriveFile(
                    employee.Url_Foto,
                    'lightbox-foto',
                    `IDCard_${employee.NIP}_${employee.Nama}.jpg`,
                  )
                }
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
              >
                {downloadingKey === 'lightbox-foto' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>Download Foto ID Card</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
