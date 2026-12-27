import { ReactNode, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Inbox as EmptyIcon } from 'lucide-react';
import { api, Leave, Role } from './api';
import { Pager, usePaged } from './feedback';

export const STATUS: Record<string, string> = {
  PENDING: 'Menunggu', APPROVED: 'Disetujui', REJECTED: 'Ditolak', CANCELLED: 'Dibatalkan',
  WAITING: 'Belum giliran', SKIPPED: 'Dilewati',
};
export const LEAVE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

export const ROLES: Record<Role, string> = {
  EMPLOYEE: 'Pegawai', SUPERVISOR: 'Supervisor', MANAGER: 'Manajer',
  DIVISION_HEAD: 'Kepala Divisi', HR: 'Staf HR', HR_DIRECTOR: 'Direktur HR',
};

export const isHr = (role: Role) => role === 'HR' || role === 'HR_DIRECTOR';

export const formatDate = (value: string) =>
  new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

export const Badge = ({ status }: { status: string }) => (
  <span className={`badge ${status.toLowerCase()}`}>{STATUS[status]}</span>
);

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Mengambil data dari API, lengkap dengan status loading dan error. */
export function useData<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    api<T>(path).then(setData).catch((e: Error) => setError(e.message));
  }, [path]);
  useEffect(load, [load]);
  return { data, setData, error, reload: load };
}

export const Skeleton = () => (
  <div className="skeleton" role="status" aria-label="Memuat"><span /><span /><span /></div>
);

export function State({ data, error }: { data: unknown; error: string }) {
  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!data) return <Skeleton />;
  return null;
}

export const PageHeader = ({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) => (
  <header className="page-header">
    <div>
      <h1>{title}</h1>
      {subtitle && <p className="muted">{subtitle}</p>}
    </div>
    <div className="actions">{children}</div>
  </header>
);

export function StatCard({ icon, label, value, hint, tone = 'teal', active, onClick, progress }: {
  icon: ReactNode; label: string; value: ReactNode; hint?: string; tone?: 'teal' | 'amber' | 'green' | 'red';
  active?: boolean; onClick: () => void; progress?: number;
}) {
  return (
    <button type="button" className={`stat ${tone}${active ? ' active' : ''}`} onClick={onClick}>
      <span className="stat-icon">{icon}</span>
      <span className="stat-body">
        <small>{label}</small>
        <strong>{value}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <ChevronRight size={18} className="stat-arrow" />
      {progress !== undefined && (
        <span className="progress"><span style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} /></span>
      )}
    </button>
  );
}

export const Empty = ({ text }: { text: string }) => (
  <div className="empty"><EmptyIcon size={32} /><p>{text}</p></div>
);

export function LeaveTable({ rows, showName, empty, paged, resetKey = '' }: { rows: Omit<Leave, 'steps'>[]; showName?: boolean; empty: string; paged?: boolean; resetKey?: string }) {
  const navigate = useNavigate();
  const pager = usePaged(rows, resetKey, paged ? 10 : Math.max(1, rows.length));
  if (rows.length === 0) return <Empty text={empty} />;
  return (
    <div className="scroll">
      <table className="stack">
        <thead>
          <tr>
            {showName && <th>Pegawai</th>}
            <th>Jenis</th><th>Tanggal</th><th>Hari</th><th>Status</th><th />
          </tr>
        </thead>
        <tbody>
          {pager.items.map((r) => (
            <tr key={r.id} className="clickable" tabIndex={0}
              onClick={() => navigate(`/cuti/${r.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/cuti/${r.id}`)}>
              {showName && <td data-label="Pegawai"><div><b>{r.user.name}</b><br /><small>{r.user.nip} · {r.user.department}</small></div></td>}
              <td data-label="Jenis">{r.leaveType.name}</td>
              <td data-label="Tanggal">{formatDate(r.startDate)} – {formatDate(r.endDate)}</td>
              <td data-label="Hari">{r.days}</td>
              <td data-label="Status"><Badge status={r.status} /></td>
              <td className="arrow"><ChevronRight size={16} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager {...pager} />
    </div>
  );
}
