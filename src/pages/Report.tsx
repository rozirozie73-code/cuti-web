import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck, ChevronDown, ClipboardList, Clock, Download, FileSpreadsheet, FileText, Table, XCircle } from 'lucide-react';
import { Report as ReportData, User } from '../api';
import { exportCsv, exportExcel, exportPdf } from '../export';
import { useDismiss } from '../feedback';
import { formatDate, LEAVE_STATUSES, LeaveTable, PageHeader, StatCard, State, STATUS, useData } from '../ui';

export default function Report({ user }: { user: User }) {
  const [filter, setFilter] = useState({ from: '', to: '' });
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [type, setType] = useState(params.get('type') ?? '');
  const [search, setSearch] = useState('');
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState('');
  const closeMenu = useCallback(() => setMenu(false), []);
  const menuRef = useDismiss(menu, closeMenu);
  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
  const report = useData<ReportData>(`/reports/leaves?${query}`);

  const all = report.data?.rows ?? [];
  const base = all.filter((r) =>
    (!type || r.leaveType.name === type) &&
    `${r.user.name} ${r.user.nip} ${r.user.department}`.toLowerCase().includes(search.toLowerCase()));
  const rows = base.filter((r) => !status || r.status === status);
  const count = (s: string) => base.filter((r) => r.status === s).length;

  async function download(format: 'csv' | 'excel' | 'pdf') {
    setMenu(false);
    setError('');
    const info = {
      printedBy: user.name,
      period: filter.from || filter.to
        ? `${filter.from ? formatDate(filter.from) : 'awal'} s.d. ${filter.to ? formatDate(filter.to) : 'akhir'}`
        : 'Semua tanggal',
    };
    try {
      if (format === 'csv') exportCsv(rows);
      else await (format === 'excel' ? exportExcel : exportPdf)(rows, info);
    } catch (e) {
      setError(`Gagal mengekspor: ${(e as Error).message}`);
    }
  }

  return (
    <>
      <PageHeader title="Laporan Pengajuan Cuti" subtitle="Klik kartu untuk menyaring data">
        <div className="dropdown" ref={menuRef}>
          <button className="btn" disabled={!rows.length} onClick={() => setMenu(!menu)}>
            <Download size={16} />Ekspor<ChevronDown size={16} />
          </button>
          {menu && (
            <div className="popup">
              <button className="menu-item" onClick={() => download('csv')}><Table size={16} />CSV</button>
              <button className="menu-item" onClick={() => download('excel')}><FileSpreadsheet size={16} />Excel</button>
              <button className="menu-item" onClick={() => download('pdf')}><FileText size={16} />PDF</button>
            </div>
          )}
        </div>
      </PageHeader>
      {error && <p className="alert">{error}</p>}
      <div className="stats cols-4">
        <StatCard icon={<ClipboardList />} label="Semua pengajuan" value={base.length} active={!status} onClick={() => setStatus('')} />
        <StatCard icon={<CalendarCheck />} tone="green" label="Disetujui" value={count('APPROVED')}
          hint={`${base.filter((r) => r.status === 'APPROVED').reduce((n, r) => n + r.days, 0)} hari`}
          active={status === 'APPROVED'} onClick={() => setStatus('APPROVED')} />
        <StatCard icon={<Clock />} tone="amber" label="Menunggu" value={count('PENDING')} active={status === 'PENDING'} onClick={() => setStatus('PENDING')} />
        <StatCard icon={<XCircle />} tone="red" label="Ditolak" value={count('REJECTED')} active={status === 'REJECTED'} onClick={() => setStatus('REJECTED')} />
      </div>
      <section className="card">
        <div className="filters">
          <label>Dari tanggal<input type="date" value={filter.from} onChange={(e) => setFilter({ ...filter, from: e.target.value })} /></label>
          <label>Sampai tanggal<input type="date" value={filter.to} onChange={(e) => setFilter({ ...filter, to: e.target.value })} /></label>
          <label>Status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua</option>
              {LEAVE_STATUSES.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
            </select>
          </label>
          <label>Jenis cuti
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Semua</option>
              {[...new Set(all.map((r) => r.leaveType.name))].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <label>Cari pegawai<input placeholder="Nama, NIP, departemen" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        </div>
        <State {...report} />
        {report.data && <LeaveTable rows={rows} showName paged resetKey={[query, status, type, search].join('|')} empty="Tidak ada data untuk filter ini." />}
      </section>
    </>
  );
}
