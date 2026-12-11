import {jsPDF} from 'jspdf';
import {PDFDocument, StandardFonts, rgb} from 'pdf-lib';
import {api} from '../services/api';
import {
  PDF_ATTACHMENT_OPTIONS,
  type Karyawan,
  type PdfAttachmentKey,
} from '../types/employee';
import {
  COMPANY_LOGO_URL,
  formatDateDisplay,
  normalizeBase64DataUrl,
} from './helpers';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

const DOC_LABELS: Record<PdfAttachmentKey, string> = PDF_ATTACHMENT_OPTIONS.reduce(
  (acc, cur) => {
    acc[cur.key] = cur.label;
    return acc;
  },
  {} as Record<PdfAttachmentKey, string>,
);

function stripDataUrlPrefix(base64OrDataUrl: string): string {
  const idx = base64OrDataUrl.indexOf(',');
  return idx >= 0 ? base64OrDataUrl.slice(idx + 1) : base64OrDataUrl;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = stripDataUrlPrefix(base64).replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function rasterizeToJpegDataUrl(
  dataUrl: string,
  maxWidth = 1400,
  quality = 0.9,
): Promise<{url: string; width: number; height: number} | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve({url: canvas.toDataURL('image/jpeg', quality), width: w, height: h});
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function fetchSafeImageForPDF(
  fileUrl: string | undefined,
  maxWidth = 360,
): Promise<{url: string; width: number; height: number} | null> {
  if (!fileUrl || !fileUrl.trim()) return null;
  try {
    const res = await api.getFileBase64(fileUrl);
    if (!res.mimeType.toLowerCase().startsWith('image/')) {
      return null;
    }
    const dataUrl = normalizeBase64DataUrl(res.base64, res.mimeType);
    return await rasterizeToJpegDataUrl(dataUrl, maxWidth, 0.88);
  } catch {
    return null;
  }
}

async function buildSingleEmployeeBiodataPdfBytes(
  emp: Karyawan,
  index: number,
  total: number,
  logoImg: {url: string; width: number; height: number} | null,
  printedAt: string,
): Promise<ArrayBuffer> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // Top corporate header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 25, 'F');

  if (logoImg) {
    const logoH = 14;
    const logoW = Math.min(26, (logoImg.width / logoImg.height) * logoH);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 5.5, logoW + 2, logoH + 2, 1.5, 1.5, 'F');
    doc.addImage(logoImg.url, 'JPEG', margin + 1, 6.5, logoW, logoH);
  }

  const headerTextX = logoImg ? margin + 24 : margin;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PT GANDA MADY INDOTAMA', headerTextX, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Profil Induk Karyawan · GMT Management Console', headerTextX, 17.5);

  doc.setFontSize(8);
  doc.text(`Dicetak: ${printedAt}`, pageWidth - margin, 17.5, {align: 'right'});

  // Employee Summary Hero Box
  let y = 32;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 33, 2, 2, 'FD');

  const empPhoto = await fetchSafeImageForPDF(emp.Url_Foto, 360);
  const photoBoxX = margin + 4;
  const photoBoxY = y + 3.5;
  const photoBoxW = 24;
  const photoBoxH = 26;

  if (empPhoto) {
    doc.addImage(empPhoto.url, 'JPEG', photoBoxX, photoBoxY, photoBoxW, photoBoxH);
  } else {
    doc.setFillColor(226, 232, 240);
    doc.rect(photoBoxX, photoBoxY, photoBoxW, photoBoxH, 'F');
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('NO PHOTO', photoBoxX + photoBoxW / 2, photoBoxY + photoBoxH / 2 + 1, {
      align: 'center',
    });
  }

  const infoX = photoBoxX + photoBoxW + 6;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(emp.Nama || '-', infoX, y + 9.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`NIP: ${emp.NIP || '-'}  ·  Jabatan: ${emp.Jabatan || '-'}`, infoX, y + 16);
  doc.text(
    `Lokasi: ${emp.Work_Location || '-'}  ·  Supervisor: ${emp.Supervisor || '-'}`,
    infoX,
    y + 21.5,
  );
  doc.text(
    `Keterangan: ${emp.Keterangan || '-'}  ·  Status Pajak: ${emp.Status || '-'}`,
    infoX,
    y + 27,
  );

  y += 40;

  const drawSectionTitle = (title: string) => {
    doc.setFillColor(15, 118, 110);
    doc.rect(margin, y, 2.5, 5, 'F');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(title, margin + 5, y + 4);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 6.5, pageWidth - margin, y + 6.5);
    y += 11;
  };

  const drawFieldGrid = (rows: [string, string][]) => {
    const colW = contentWidth / 2;
    for (let r = 0; r < rows.length; r += 2) {
      const left = rows[r];
      const right = rows[r + 1];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(100, 116, 139);
      doc.text(left[0], margin, y);
      if (right) doc.text(right[0], margin + colW, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);

      const leftLines = doc.splitTextToSize(left[1] || '-', colW - 6);
      doc.text(leftLines, margin, y + 4.2);

      let rightLines: string[] = [];
      if (right) {
        rightLines = doc.splitTextToSize(right[1] || '-', colW - 6);
        doc.text(rightLines, margin + colW, y + 4.2);
      }

      const lineCount = Math.max(leftLines.length, rightLines.length, 1);
      y += 5.5 + lineCount * 4.2;
    }
  };

  // Bagian 1: Data Pribadi & Kontak
  drawSectionTitle('1. Data Pribadi & Kontak');
  drawFieldGrid([
    ['NIK KTP', emp.NIK_KTP || '-'],
    ['Jenis Kelamin', emp.Jenis_Kelamin || '-'],
    ['Pendidikan Terakhir', emp.Pendidikan_Terakhir || '-'],
    ['No. Telepon', emp.No_Telp || '-'],
    ['Email', emp.Email || '-'],
    ['Alamat', emp.Alamat || '-'],
  ]);

  y += 3;

  // Bagian 2: Kepegawaian & Kontrak
  drawSectionTitle('2. Kepegawaian & Kontrak');
  const employmentRows: [string, string][] = [
    ['Jabatan', emp.Jabatan || '-'],
    ['Work Location', emp.Work_Location || '-'],
    ['Cost Center', emp.Cost_Center || '-'],
    ['Supervisor', emp.Supervisor || '-'],
    ['Nomor Kontrak', emp.No_Kontrak || '-'],
    ['Tanggal Join', formatDateDisplay(emp.Tanggal_Join)],
    ['Tanggal Awal Kontrak', formatDateDisplay(emp.Tanggal_Awal_Kontrak)],
    ['Tanggal Berakhir Kontrak', formatDateDisplay(emp.Tanggal_Berakhir_Kontrak)],
    ['Status Pajak', emp.Status || '-'],
    ['BPJS', emp.BPJS || '-'],
    ['Keterangan', emp.Keterangan || '-'],
    ['Tanggal Resign', formatDateDisplay(emp.Tanggal_Resign)],
  ];
  if (emp.Alasan_Resign) {
    employmentRows.push(['Alasan Resign', emp.Alasan_Resign]);
  }
  drawFieldGrid(employmentRows);

  y += 3;

  // Bagian 3: Status Kelengkapan Dokumen (2-column compact layout)
  drawSectionTitle('3. Status Kelengkapan Dokumen');
  const docStatuses: [string, boolean][] = [
    ['Foto Profile / ID Card', Boolean(emp.Url_Foto && emp.Url_Foto.trim())],
    ['Curriculum Vitae (CV)', Boolean(emp.Url_CV && emp.Url_CV.trim())],
    ['Kartu Tanda Penduduk (KTP)', Boolean(emp.Url_KTP && emp.Url_KTP.trim())],
    ['Kartu Keluarga (KK)', Boolean(emp.Url_KK && emp.Url_KK.trim())],
    ['Ijazah Terakhir', Boolean(emp.Url_Ijazah && emp.Url_Ijazah.trim())],
    ['Kartu BPJS Ketenagakerjaan', Boolean(emp.Url_BPJS_TK && emp.Url_BPJS_TK.trim())],
    ['Kartu BPJS Kesehatan', Boolean(emp.Url_BPJS_Kesehatan && emp.Url_BPJS_Kesehatan.trim())],
    ['Dokumen Pendukung Resign', Boolean(emp.Url_Doc_Resign && emp.Url_Doc_Resign.trim())],
  ];

  const halfW = contentWidth / 2 - 3;
  for (let r = 0; r < docStatuses.length; r += 2) {
    const left = docStatuses[r];
    const right = docStatuses[r + 1];

    const renderDocItem = (item: [string, boolean], startX: number) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(`• ${item[0]}`, startX, y);

      doc.setFont('helvetica', 'bold');
      if (item[1]) {
        doc.setTextColor(21, 128, 61);
        doc.text('Lengkap', startX + halfW, y, {align: 'right'});
      } else {
        doc.setTextColor(185, 28, 28);
        doc.text('Belum Ada', startX + halfW, y, {align: 'right'});
      }
    };

    renderDocItem(left, margin);
    if (right) {
      renderDocItem(right, margin + contentWidth / 2 + 3);
    }
    y += 5.5;
  }

  // Page Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 282, pageWidth - margin, 282);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('PT Ganda Mady Indotama — Database Karyawan GMT', margin, 287);
  doc.text(`Profil ${index + 1} dari ${total}`, pageWidth - margin, 287, {
    align: 'right',
  });

  return doc.output('arraybuffer');
}

export async function generateEmployeesPDF(
  employees: Karyawan[],
  selectedDocs: PdfAttachmentKey[] = [],
  onProgress?: (message: string) => void,
): Promise<void> {
  if (employees.length === 0) {
    throw new Error('Tidak ada data karyawan untuk dicetak.');
  }

  // Prefer local /logo.png in public/, fallback to Drive logo via getFileBase64
  let logoImg: {url: string; width: number; height: number} | null = null;
  try {
    const resp = await fetch('/logo.png');
    if (resp.ok && resp.headers.get('content-type')?.startsWith('image/')) {
      logoImg = await rasterizeToJpegDataUrl('/logo.png', 360);
    }
  } catch {
    // ignore and fall back
  }
  if (!logoImg) {
    logoImg = await fetchSafeImageForPDF(COMPANY_LOGO_URL, 360);
  }

  const printedAt = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const masterPdf = await PDFDocument.create();
  const helveticaBold = await masterPdf.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await masterPdf.embedFont(StandardFonts.Helvetica);

  for (let i = 0; i < employees.length; i++) {
    const emp = employees[i];
    onProgress?.(`Membuat biodata (${i + 1}/${employees.length}): ${emp.Nama}...`);

    // 1) Generate biodata A4 with jsPDF and merge into master PDFDocument
    const bioBuffer = await buildSingleEmployeeBiodataPdfBytes(
      emp,
      i,
      employees.length,
      logoImg,
      printedAt,
    );
    const bioPdf = await PDFDocument.load(bioBuffer);
    const bioPages = await masterPdf.copyPages(bioPdf, bioPdf.getPageIndices());
    bioPages.forEach((p) => masterPdf.addPage(p));

    // 2) Fetch and append checked attachments from Google Drive
    for (const docKey of selectedDocs) {
      const rawUrl = emp[docKey];
      const fileUrl = typeof rawUrl === 'string' ? rawUrl.trim() : '';
      if (!fileUrl) continue;

      const docLabel = DOC_LABELS[docKey] || docKey;
      onProgress?.(`Mengambil ${docLabel} (${emp.Nama})...`);

      try {
        const res = await api.getFileBase64(fileUrl);
        const mime = (res.mimeType || '').toLowerCase();
        const rawBase64 = stripDataUrlPrefix(res.base64 || '');
        if (!rawBase64) continue;

        const isPdf = mime.includes('pdf') || rawBase64.startsWith('JVBERi0');
        if (isPdf) {
          const pdfBytes = base64ToUint8Array(rawBase64);
          const attachPdf = await PDFDocument.load(pdfBytes, {ignoreEncryption: true});
          const attachPages = await masterPdf.copyPages(
            attachPdf,
            attachPdf.getPageIndices(),
          );
          attachPages.forEach((p) => masterPdf.addPage(p));
        } else if (mime.startsWith('image/') || !mime) {
          const dataUrl = normalizeBase64DataUrl(
            rawBase64,
            res.mimeType || 'image/jpeg',
          );
          const rasterized = await rasterizeToJpegDataUrl(dataUrl, 1600, 0.9);
          if (!rasterized) continue;

          const jpgBytes = base64ToUint8Array(rasterized.url);
          const embeddedImg = await masterPdf.embedJpg(jpgBytes);
          const page = masterPdf.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);

          const sideMargin = 36;
          const topHeaderH = 44;
          const bottomMargin = 36;

          // Caption header
          page.drawText(`${emp.Nama || '-'} (NIP ${emp.NIP || '-'})`, {
            x: sideMargin,
            y: A4_HEIGHT_PT - 28,
            size: 10,
            font: helveticaBold,
            color: rgb(0.06, 0.09, 0.16),
          });
          page.drawText(`Lampiran: ${docLabel}`, {
            x: sideMargin,
            y: A4_HEIGHT_PT - 41,
            size: 8.5,
            font: helvetica,
            color: rgb(0.39, 0.45, 0.55),
          });

          const availW = A4_WIDTH_PT - sideMargin * 2;
          const availH = A4_HEIGHT_PT - topHeaderH - bottomMargin - 20;
          const scale = Math.min(availW / embeddedImg.width, availH / embeddedImg.height, 1);
          const drawW = embeddedImg.width * scale;
          const drawH = embeddedImg.height * scale;

          const drawX = (A4_WIDTH_PT - drawW) / 2;
          const drawY = bottomMargin + (availH - drawH) / 2;

          page.drawImage(embeddedImg, {
            x: drawX,
            y: drawY,
            width: drawW,
            height: drawH,
          });
        }
      } catch {
        // Skip unreadable/corrupted attachment gracefully so export completes
      }
    }
  }

  onProgress?.('Menyusun file PDF gabungan...');
  const finalBytes = await masterPdf.save();
  const blob = new Blob([new Uint8Array(finalBytes)], {type: 'application/pdf'});
  const blobUrl = URL.createObjectURL(blob);

  const fileName =
    employees.length === 1
      ? `Profil_${employees[0].NIP}_${(employees[0].Nama || 'Karyawan').replace(/\s+/g, '_')}.pdf`
      : `Profil_Karyawan_GMT_${new Date().toISOString().slice(0, 10)}.pdf`;

  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}
