import { useSearchParams } from 'react-router-dom';
import { Balance, Leave, LeaveType } from '../api';
import { LEAVE_STATUSES, LeaveTable, PageHeader, State, STATUS, useData } from '../ui';

export default function History() {
  const [params, setParams] = useSearchParams();
  const leaves = useData<Leave[]>('/leaves/mine');
  const types = useData<LeaveType[]>('/leave-types');
  const balances = useData<Balance[]>('/balances');
  const status = params.get('status') ?? '';
  const type = params.get('type') ?? '';
  const year = params.get('year') ?? '';

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };
  const rows = leaves.data?.filter((l) =>
    (!status || l.status === status) &&
    (!type || l.leaveTypeId === Number(type)) &&
    (!year || (l.startDate.slice(0, 4) <= year && l.endDate.slice(0, 4) >= year)));
  const balance = balances.data?.find((b) => b.leaveTypeId === Number(type) && b.year === Number(year));

  return (
    <>
      <PageHeader title="Riwayat Cuti" subtitle="Semua pengajuan cuti Anda" />
      {balance && (
        <div className="info">
          <b>{balance.name} {balance.year}:</b> jatah {balance.quota} hari, terpakai atau sedang diajukan {balance.used} hari,
          sisa {balance.remaining} hari.
        </div>
      )}
      <div className="tabs">
        {['', ...LEAVE_STATUSES].map((s) => (
          <button key={s} className={status === s ? 'active' : ''} onClick={() => set('status', s)}>
            {s ? STATUS[s] : 'Semua'}
          </button>
        ))}
      </div>
      <section className="card">
        <div className="filters two">
          <label>Jenis cuti
            <select value={type} onChange={(e) => set('type', e.target.value)}>
              <option value="">Semua jenis</option>
              {types.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label>Tahun
            <select value={year} onChange={(e) => set('year', e.target.value)}>
              <option value="">Semua tahun</option>
              {Array.from({ length: 4 }, (_, i) => new Date().getFullYear() - 1 + i).map((y) => <option key={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <State {...leaves} />
        {rows && <LeaveTable rows={rows} empty="Tidak ada pengajuan untuk pilihan ini." />}
      </section>
    </>
  );
}
