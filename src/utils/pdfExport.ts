import {jsPDF} from 'jspdf';
import {api} from '../services/api';
import type {Karyawan} from '../types/employee';
import {
  COMPANY_LOGO_URL,
  formatDateDisplay,
  normalizeBase64DataUrl,
} from './helpers';

async function rasterizeToJpegDataUrl(
  dataUrl: string,
  maxWidth = 360,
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
        resolve({url: canvas.toDataURL('image/jpeg', 0.88), width: w, height: h});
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
): Promise<{url: string; width: number; height: number} | null> {
  if (!fileUrl || !fileUrl.trim()) return null;
  try {
    const res = await api.getFileBase64(fileUrl);
    const dataUrl = normalizeBase64DataUrl(res.base64, res.mimeType);
    return await rasterizeToJpegDataUrl(dataUrl);
  } catch {
    return null;
  }
}

export async function generateEmployeesPDF(
  employees: Karyawan[],
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  if (employees.length === 0) {
    throw new Error('Tidak ada data karyawan untuk dicetak.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // Prefer local /logo.png in public/, fallback to Drive logo via getFileBase64
  let logoImg: {url: string; width: number; height: number} | null = null;
  try {
    const resp = await fetch('/logo.png');
    if (resp.ok && resp.headers.get('content-type')?.startsWith('image/')) {
      logoImg = await rasterizeToJpegDataUrl('/logo.png');
    }
  } catch {
    // ignore and fall back
  }
  if (!logoImg) {
    logoImg = await fetchSafeImageForPDF(COMPANY_LOGO_URL);
  }
  const printedAt = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  for (let i = 0; i < employees.length; i++) {
    const emp = employees[i];
    onProgress?.(i + 1, employees.length);

    if (i > 0) {
      doc.addPage();
    }

    // Top corporate header bar
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 26, 'F');

    if (logoImg) {
      const logoH = 14;
      const logoW = Math.min(26, (logoImg.width / logoImg.height) * logoH);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 6, logoW + 2, logoH + 2, 1.5, 1.5, 'F');
      doc.addImage(logoImg.url, 'JPEG', margin + 1, 7, logoW, logoH);
    }

    const headerTextX = logoImg ? margin + 24 : margin;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('PT GANDA MADY INDOTAMA', headerTextX, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text('Profil Induk Karyawan · GMT Management Console', headerTextX, 18);

    doc.setFontSize(8);
    doc.text(`Dicetak: ${printedAt}`, pageWidth - margin, 18, {align: 'right'});

    // Employee Summary Hero Box
    let y = 34;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');

    const empPhoto = await fetchSafeImageForPDF(emp.Url_Foto);
    const photoBoxX = margin + 4;
    const photoBoxY = y + 4;
    const photoBoxW = 24;
    const photoBoxH = 26;

    if (empPhoto) {
      doc.addImage(empPhoto.url, 'JPEG', photoBoxX, photoBoxY, photoBoxW, photoBoxH);
    } else {
      doc.setFillColor(226, 232, 240);
      doc.rect(photoBoxX, photoBoxY, photoBoxW, photoBoxH, 'F');
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('NO PHOTO', photoBoxX + photoBoxW / 2, photoBoxY + photoBoxH / 2 + 1, {
        align: 'center',
      });
    }

    const infoX = photoBoxX + photoBoxW + 6;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(emp.Nama || '-', infoX, y + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`NIP: ${emp.NIP || '-'}  ·  Jabatan: ${emp.Jabatan || '-'}`, infoX, y + 16.5);
    doc.text(
      `Lokasi: ${emp.Work_Location || '-'}  ·  Supervisor: ${emp.Supervisor || '-'}`,
      infoX,
      y + 22,
    );
    doc.text(
      `Keterangan: ${emp.Keterangan || '-'}  ·  Status Pajak: ${emp.Status || '-'}`,
      infoX,
      y + 27.5,
    );

    y += 42;

    const drawSectionTitle = (title: string) => {
      doc.setFillColor(15, 118, 110);
      doc.rect(margin, y, 2.5, 5, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(title, margin + 5, y + 4);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 7, pageWidth - margin, y + 7);
      y += 12;
    };

    const drawFieldGrid = (rows: [string, string][]) => {
      const colW = contentWidth / 2;
      for (let r = 0; r < rows.length; r += 2) {
        const left = rows[r];
        const right = rows[r + 1];

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(left[0], margin, y);
        if (right) doc.text(right[0], margin + colW, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);

        const leftLines = doc.splitTextToSize(left[1] || '-', colW - 6);
        doc.text(leftLines, margin, y + 4.5);

        let rightLines: string[] = [];
        if (right) {
          rightLines = doc.splitTextToSize(right[1] || '-', colW - 6);
          doc.text(rightLines, margin + colW, y + 4.5);
        }

        const lineCount = Math.max(leftLines.length, rightLines.length, 1);
        y += 6 + lineCount * 4.5;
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

    y += 4;

    // Bagian 2: Kepegawaian & Kontrak
    drawSectionTitle('2. Kepegawaian & Kontrak');
    drawFieldGrid([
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
    ]);

    y += 4;

    // Bagian 3: Status Kelengkapan Dokumen
    drawSectionTitle('3. Status Kelengkapan Dokumen');
    const docStatuses: [string, boolean][] = [
      ['Foto Profile / ID Card', Boolean(emp.Url_Foto && emp.Url_Foto.trim())],
      ['Curriculum Vitae (CV)', Boolean(emp.Url_CV && emp.Url_CV.trim())],
      ['Kartu Tanda Penduduk (KTP)', Boolean(emp.Url_KTP && emp.Url_KTP.trim())],
      ['Kartu Keluarga (KK)', Boolean(emp.Url_KK && emp.Url_KK.trim())],
      ['Ijazah Terakhir', Boolean(emp.Url_Ijazah && emp.Url_Ijazah.trim())],
    ];

    docStatuses.forEach(([label, exists]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text(`•  ${label}`, margin + 2, y);

      doc.setFont('helvetica', 'bold');
      if (exists) {
        doc.setTextColor(21, 128, 61);
        doc.text('Lengkap', pageWidth - margin, y, {align: 'right'});
      } else {
        doc.setTextColor(185, 28, 28);
        doc.text('Belum Ada', pageWidth - margin, y, {align: 'right'});
      }
      y += 6;
    });

    // Page Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, 282, pageWidth - margin, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('PT Ganda Mady Indotama — Database Karyawan GMT', margin, 287);
    doc.text(`Halaman ${i + 1} dari ${employees.length}`, pageWidth - margin, 287, {
      align: 'right',
    });
  }

  const fileName =
    employees.length === 1
      ? `Profil_${employees[0].NIP}_${(employees[0].Nama || 'Karyawan').replace(/\s+/g, '_')}.pdf`
      : `Profil_Karyawan_GMT_${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(fileName);
}
