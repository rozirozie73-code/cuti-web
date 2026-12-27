import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck, CalendarClock, CalendarPlus, CheckSquare, Clock, Users, Wallet,
} from 'lucide-react';
import { Balance, Leave, Report, User } from '../api';
import { Empty, formatDate, LeaveTable, PageHeader, ROLES, StatCard, State, useData } from '../ui';

interface Entry { id: number | null; name: string; type: string; startDate: string; endDate: string; status: string }

const iso = (d: Date) => d.toLocaleDateString('en-CA');

/** Setiap peran hanya melihat hal yang perlu ia kerjakan. */
export default function Home({ user }: { user: User }) {
  const subtitle = `${ROLES[user.role]} · ${user.department} · ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`;
  return (
    <>
      <PageHeader title={`Halo, ${user.name}`} subtitle={subtitle}>
        <Link className="btn" to="/ajukan"><CalendarPlus size={16} />Ajukan cuti</Link>
      </PageHeader>
      {user.role === 'EMPLOYEE' && (
        <>
          <MyLeave />
          <Team title="Rekan satu tim yang cuti (14 hari ke depan)" user={user} />
        </>
      )}
      {['SUPERVISOR', 'MANAGER', 'DIVISION_HEAD'].includes(user.role) && (
        <>
          <Queue title="Perlu persetujuan Anda" />
          <Team title="Jadwal cuti tim (14 hari ke depan)" user={user} />
          <MySummary />
        </>
      )}
      {user.role === 'HR' && (
        <>
          <DailyWork />
          <Queue title="Perlu divalidasi" />
          <Team title="Pegawai yang cuti hari ini" user={user} days={0} />
          <MySummary />
        </>
      )}
      {user.role === 'HR_DIRECTOR' && (
        <>
          <Company />
          <Queue title="Persetujuan Direktur" />
          <MySummary />
        </>
      )}
    </>
  );
}

/** Data ringkasan untuk HR dan Direktur HR. */
function useCompany() {
  const users = useData<User[]>('/users');
  const report = useData<Report>('/reports/leaves');
  const today = iso(new Date());
  const rows = report.data?.rows;
  return {
    rows,
    error: report.error || users.error,
    active: users.data?.filter((u) => u.active).length ?? '–',
    pending: rows?.filter((r) => r.status === 'PENDING').length ?? '–',
    today: rows?.filter((r) => r.status === 'APPROVED' && r.startDate <= today && r.endDate >= today).length ?? '–',
    approved: rows?.filter((r) => r.status === 'APPROVED').length ?? '–',
  };
}

/** Staf HR: pekerjaan harian. */
function DailyWork() {
  const data = useCompany();
  const inbox = useData<Leave[]>('/leaves/inbox');
  const navigate = useNavigate();
  return (
    <>
      <State data={data.rows} error={data.error} />
      <div className="stats cols-4">
        <StatCard icon={<CheckSquare />} tone="amber" label="Perlu divalidasi" value={inbox.data?.length ?? '–'}
          onClick={() => navigate('/persetujuan')} />
        <StatCard icon={<CalendarClock />} label="Cuti hari ini" value={data.today} onClick={() => navigate('/kalender')} />
        <StatCard icon={<Clock />} label="Masih berjalan" hint="semua jenjang" value={data.pending}
          onClick={() => navigate('/laporan?status=PENDING')} />
        <StatCard icon={<Users />} tone="green" label="Pegawai aktif" value={data.active}
          onClick={() => navigate('/kelola/pegawai')} />
      </div>
    </>
  );
}

/** Direktur HR: gambaran cuti seluruh perusahaan. */
function Company() {
  const data = useCompany();
  const navigate = useNavigate();
  const year = String(new Date().getFullYear());
  const thisYear = data.rows?.filter((r) => r.startDate.startsWith(year) && (r.status === 'APPROVED' || r.status === 'PENDING')) ?? [];
  const byType = Object.entries(
    thisYear.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.leaveType.name]: (acc[r.leaveType.name] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...byType.map(([, n]) => n));

  return (
    <>
      <State data={data.rows} error={data.error} />
      <div className="stats cols-4">
        <StatCard icon={<Users />} label="Pegawai aktif" value={data.active} onClick={() => navigate('/kelola/pegawai')} />
        <StatCard icon={<CalendarClock />} label="Cuti hari ini" value={data.today} onClick={() => navigate('/kalender')} />
        <StatCard icon={<Clock />} tone="amber" label="Masih berjalan" value={data.pending}
          onClick={() => navigate('/laporan?status=PENDING')} />
        <StatCard icon={<CalendarCheck />} tone="green" label="Total disetujui" value={data.approved}
          onClick={() => navigate('/laporan?status=APPROVED')} />
      </div>
      <section className="card">
        <h2>Pengajuan per jenis cuti, {year}</h2>
        {byType.length === 0 && <Empty text="Belum ada data tahun ini." />}
        {byType.map(([name, total]) => (
          <button key={name} className="bar" onClick={() => navigate(`/laporan?type=${encodeURIComponent(name)}`)}>
            <span>{name}</span>
            <span className="bar-track"><span style={{ width: `${(total / max) * 100}%` }} /></span>
            <b>{total}</b>
          </button>
        ))}
      </section>
    </>
  );
}

/** Ringkasan cuti pribadi untuk atasan dan HR, satu kartu kecil. */
function MySummary() {
  const balances = useData<Balance[]>('/balances');
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  return (
    <section className="card">
      <div className="card-head"><h2>Cuti saya</h2><Link to="/riwayat">Lihat riwayat</Link></div>
      <State {...balances} />
      <div className="chips">
        {balances.data?.filter((b) => b.year === year).map((b) => (
          <button key={b.leaveTypeId} className="btn ghost"
            onClick={() => navigate(`/riwayat?type=${b.leaveTypeId}&year=${b.year}`)}>
            <Wallet size={16} />Sisa {b.name}: {b.remaining} dari {b.quota} hari
          </button>
        ))}
      </div>
    </section>
  );
}

/** Antrean persetujuan untuk atasan dan HR. */
function Queue({ title }: { title: string }) {
  const inbox = useData<Leave[]>('/leaves/inbox');
  return (
    <section className="card">
      <div className="card-head">
        <h2><CheckSquare size={18} /> {title} ({inbox.data?.length ?? 0})</h2>
        <Link to="/persetujuan">Lihat semua</Link>
      </div>
      <State {...inbox} />
      {inbox.data && <LeaveTable rows={inbox.data.slice(0, 5)} showName empty="Tidak ada pengajuan yang menunggu Anda." />}
    </section>
  );
}

function Team({ title, user, days = 14 }: { title: string; user: User; days?: number }) {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const first = useData<{ leaves: Entry[] }>(`/calendar?month=${iso(now).slice(0, 7)}`);
  const second = useData<{ leaves: Entry[] }>(`/calendar?month=${iso(next).slice(0, 7)}`);
  const navigate = useNavigate();
  const today = iso(now);
  const limit = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  // Cuti yang melewati pergantian bulan muncul di dua respons, jadi disaring.
  const list = new Map(
    [...(first.data?.leaves ?? []), ...(second.data?.leaves ?? [])]
      .filter((l) => l.status === 'APPROVED' && l.endDate >= today && l.startDate <= limit && l.name !== user.name)
      .map((l) => [`${l.name}-${l.startDate}`, l]),
  );

  return (
    <section className="card">
      <div className="card-head"><h2>{title}</h2><Link to="/kalender">Buka kalender</Link></div>
      <State data={first.data} error={first.error} />
      {first.data && list.size === 0 && <Empty text={days ? 'Tidak ada yang cuti dalam waktu dekat.' : 'Tidak ada yang cuti hari ini.'} />}
      {[...list.values()].slice(0, 6).map((l) => (
        <button key={`${l.name}-${l.startDate}`} className="menu-item" disabled={!l.id} onClick={() => navigate(`/cuti/${l.id}`)}>
          <span><b>{l.name}</b><br /><small>{l.type} · {formatDate(l.startDate)} – {formatDate(l.endDate)}</small></span>
        </button>
      ))}
    </section>
  );
}

function MyLeave() {
  const balances = useData<Balance[]>('/balances');
  const leaves = useData<Leave[]>('/leaves/mine');
  const navigate = useNavigate();
  const count = (status: string) => leaves.data?.filter((l) => l.status === status).length ?? '–';
  const today = iso(new Date());
  const upcoming = leaves.data
    ?.filter((l) => l.status === 'APPROVED' && l.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];

  return (
    <>
      <h2 className="section-title">Cuti saya</h2>
      <State {...balances} />
      <div className="stats cols-4">
        {balances.data?.map((b) => (
          <StatCard key={`${b.leaveTypeId}-${b.year}`} icon={<Wallet />} label={`Sisa ${b.name}`} value={b.remaining}
            hint={`dari ${b.quota} hari (${b.year})`} progress={b.quota ? b.remaining / b.quota : 0}
            onClick={() => navigate(`/riwayat?type=${b.leaveTypeId}&year=${b.year}`)} />
        ))}
      </div>
      <div className="stats cols-3">
        <StatCard icon={<Clock />} tone="amber" label="Pengajuan menunggu" value={count('PENDING')}
          onClick={() => navigate('/riwayat?status=PENDING')} />
        <StatCard icon={<CalendarCheck />} tone="green" label="Pengajuan disetujui" value={count('APPROVED')}
          onClick={() => navigate('/riwayat?status=APPROVED')} />
        <StatCard icon={<CalendarClock />} label="Jadwal cuti terdekat"
          value={upcoming ? formatDate(upcoming.startDate) : '–'} hint={upcoming?.leaveType.name ?? 'Belum ada'}
          onClick={() => navigate(upcoming ? `/cuti/${upcoming.id}` : '/ajukan')} />
      </div>
      <section className="card">
        <div className="card-head"><h2>Pengajuan terbaru saya</h2><Link to="/riwayat">Lihat semua</Link></div>
        <State {...leaves} />
        {leaves.data && <LeaveTable rows={leaves.data.slice(0, 5)} empty="Belum ada pengajuan." />}
      </section>
    </>
  );
}
