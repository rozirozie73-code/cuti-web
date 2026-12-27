import { Leave } from './api';
import { formatDate, saveBlob, STATUS } from './ui';

type Row = Omit<Leave, 'steps'>;
export interface ExportInfo { period: string; printedBy: string }

const HEADERS = ['No', 'NIP', 'Nama', 'Departemen', 'Jenis Cuti', 'Mulai', 'Selesai', 'Hari', 'Status', 'Alasan'];
const toTable = (rows: Row[]) =>
  rows.map((r, i) => [i + 1, r.user.nip, r.user.name, r.user.department, r.leaveType.name,
    formatDate(r.startDate), formatDate(r.endDate), r.days, STATUS[r.status], r.reason]);

const APP = 'SiCuti - Sistem Pengajuan Cuti Pegawai';
const TITLE = 'Laporan Pengajuan Cuti';
const meta = (info: ExportInfo) =>
  [`Periode: ${info.period}`, `Dicetak: ${new Date().toLocaleString('id-ID')} oleh ${info.printedBy}`];
const stamp = () => new Date().toLocaleDateString('en-CA');

const logo = async () => new Uint8Array(await (await fetch('/logo.png')).arrayBuffer());

/** CSV hanya teks, jadi tidak bisa memuat logo maupun warna. */
export function exportCsv(rows: Row[]) {
  // Awalan ' mencegah Excel menjalankan teks isian pengguna sebagai rumus.
  const cell = (v: unknown) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [HEADERS, ...toTable(rows)].map((l) => l.map(cell).join(';')).join('\r\n');
  saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `laporan-cuti-${stamp()}.csv`);
}

export async function exportExcel(rows: Row[], info: ExportInfo) {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('Laporan Cuti', {
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  [6, 12, 26, 18, 24, 15, 15, 7, 13, 40].forEach((w, i) => (sheet.getColumn(i + 1).width = w));

  const image = book.addImage({ buffer: (await logo()).buffer, extension: 'png' });
  sheet.addImage(image, { tl: { col: 0.2, row: 0.2 }, ext: { width: 64, height: 64 } });
  [TITLE, APP, ...meta(info)].forEach((text, i) => {
    const c = sheet.getCell(i + 1, 3);
    c.value = text;
    c.font = i === 0 ? { size: 16, bold: true, color: { argb: 'FF0F4C5C' } } : { size: 10 };
  });

  const border = { style: 'thin' as const, color: { argb: 'FFBFCDD4' } };
  [HEADERS, ...toTable(rows)].forEach((values, i) => {
    const row = sheet.getRow(i + 6);
    row.values = values;
    row.eachCell((c) => {
      c.border = { top: border, bottom: border, left: border, right: border };
      c.alignment = { vertical: 'top', wrapText: true };
      if (i === 0) {
        c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F4C5C' } };
      }
    });
  });
  sheet.views = [{ state: 'frozen', ySplit: 6 }];
  sheet.autoFilter = { from: { row: 6, column: 1 }, to: { row: 6 + rows.length, column: HEADERS.length } };

  const buffer = await book.xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `laporan-cuti-${stamp()}.xlsx`);
}

async function newPdf(title: string, lines: string[], orientation: 'landscape' | 'portrait') {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation });
  doc.addImage(await logo(), 'PNG', 14, 10, 18, 18);
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(15, 76, 92).text(title, 37, 17);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(80).text([APP, ...lines], 37, 22.5);
  const width = doc.internal.pageSize.getWidth();
  doc.setDrawColor(242, 169, 59).setLineWidth(0.8).line(14, 36, width - 14, 36);
  return { doc, autoTable };
}

export async function exportPdf(rows: Row[], info: ExportInfo) {
  const { doc, autoTable } = await newPdf(TITLE, meta(info), 'landscape');
  autoTable(doc, {
    startY: 41,
    head: [HEADERS],
    body: toTable(rows),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 76, 92] },
    columnStyles: { 0: { cellWidth: 9 }, 7: { cellWidth: 11 }, 9: { cellWidth: 55 } },
    didDrawPage: () => {
      const { height, width } = doc.internal.pageSize;
      doc.setFontSize(8).setTextColor(120).text(`Halaman ${doc.getNumberOfPages()}`, width - 30, height - 7);
    },
  });
  doc.save(`laporan-cuti-${stamp()}.pdf`);
}

/** Surat cuti untuk satu pengajuan yang sudah disetujui. */
export async function exportLetter(leave: Leave) {
  const { doc, autoTable } = await newPdf('Surat Persetujuan Cuti', [`Nomor pengajuan: #${leave.id}`], 'portrait');
  autoTable(doc, {
    startY: 42,
    theme: 'plain',
    body: [
      ['Nama', leave.user.name], ['NIP', leave.user.nip], ['Departemen', leave.user.department],
      ['Jenis cuti', leave.leaveType.name],
      ['Tanggal', `${formatDate(leave.startDate)} - ${formatDate(leave.endDate)}`],
      ['Lama', `${leave.days} hari kerja`], ['Alasan', leave.reason],
    ],
    columnStyles: { 0: { cellWidth: 35, fontStyle: 'bold' } },
  });
  autoTable(doc, {
    head: [['Jenjang', 'Disetujui oleh', 'Waktu']],
    body: leave.steps.map((s) => [s.label, s.decidedBy?.name ?? '-',
      s.decidedAt ? new Date(s.decidedAt).toLocaleString('id-ID') : '-']),
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 92] },
  });
  doc.save(`surat-cuti-${leave.id}.pdf`);
}
