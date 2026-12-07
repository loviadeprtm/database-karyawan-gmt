import * as XLSX from 'xlsx';
import {MASTER_EXCEL_COLUMNS, type Karyawan} from '../types/employee';

export function exportMasterExcel(employees: Karyawan[]): void {
  const rows = employees.map((emp) => {
    const record: Record<string, string> = {};
    MASTER_EXCEL_COLUMNS.forEach((col) => {
      const val = emp[col.key];
      record[col.label] = val === null || val === undefined ? '' : String(val);
    });
    return record;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: MASTER_EXCEL_COLUMNS.map((c) => c.label),
  });

  worksheet['!cols'] = MASTER_EXCEL_COLUMNS.map((col) => {
    if (String(col.key).startsWith('Url_')) return {wch: 36};
    if (col.key === 'Alamat') return {wch: 34};
    if (col.key === 'Nama' || col.key === 'Email') return {wch: 24};
    return {wch: 18};
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Master Karyawan');

  const fileName = `Master_Karyawan_GMT_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}
