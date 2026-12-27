import { ReactNode, useCallback, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, CalendarDays, CalendarPlus, CheckSquare, FileBarChart, History, LayoutDashboard,
  LogOut, Menu, PartyPopper, Tags, Users,
} from 'lucide-react';
import { api, User } from './api';
import Avatar from './Avatar';
import { useDismiss } from './feedback';
import { isHr, ROLES } from './ui';

interface Notif { id: number; requestId: number | null; message: string; isRead: boolean; createdAt: string }

export default function Layout({ user, onLogout, children }: { user: User; onLogout: () => void; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const [notif, setNotif] = useState<{ items: Notif[]; unread: number }>({ items: [], unread: 0 });
  const closeBell = useCallback(() => setBell(false), []);
  const bellRef = useDismiss(bell, closeBell);
  const location = useLocation();
  const navigate = useNavigate();

  const load = useCallback(() => {
    api<{ items: Notif[]; unread: number }>('/notifications').then(setNotif).catch(() => {});
  }, []);
  // Dimuat ulang saat pindah halaman dan setiap 20 detik.
  useEffect(() => { setMenu(false); setBell(false); load(); }, [location.pathname, load]);
  useEffect(() => { const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);

  async function open(n: Notif) {
    await api(`/notifications/${n.id}/read`, undefined, 'POST');
    setBell(false);
    load();
    if (n.requestId) navigate(`/cuti/${n.requestId}`);
  }

  const link = (to: string, icon: ReactNode, text: string) => (
    <NavLink to={to} end={to === '/'}>{icon}{text}</NavLink>
  );

  return (
    <div className="shell">
      <aside className={menu ? 'open' : ''}>
        <NavLink to="/" className="brand"><img src="/logo.svg" alt="" />SiCuti</NavLink>
        <nav>
          {link('/', <LayoutDashboard size={18} />, 'Dashboard')}
          {link('/ajukan', <CalendarPlus size={18} />, 'Ajukan Cuti')}
          {link('/riwayat', <History size={18} />, 'Riwayat')}
          {user.role !== 'EMPLOYEE' && link('/persetujuan', <CheckSquare size={18} />, 'Persetujuan')}
          {link('/kalender', <CalendarDays size={18} />, 'Kalender')}
          {user.role !== 'EMPLOYEE' && link('/laporan', <FileBarChart size={18} />, isHr(user.role) ? 'Laporan' : 'Laporan Tim')}
          {isHr(user.role) && (
            <>
              <span className="nav-title">Kelola data</span>
              {link('/kelola/pegawai', <Users size={18} />, 'Pegawai')}
              {link('/kelola/jenis-cuti', <Tags size={18} />, 'Jenis Cuti')}
              {link('/kelola/hari-libur', <PartyPopper size={18} />, 'Hari Libur')}
            </>
          )}
        </nav>
        <button type="button" className="logout" onClick={onLogout}><LogOut size={18} />Logout</button>
      </aside>
      {menu && <div className="backdrop" onClick={() => setMenu(false)} />}

      <div className="content">
        <div className="topbar">
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <div className="spacer" />
          <div className="dropdown" ref={bellRef}>
            <button className="icon-btn" aria-label="Notifikasi" onClick={() => setBell(!bell)}>
              <Bell size={20} />
              {notif.unread > 0 && <span className="dot">{notif.unread > 9 ? '9+' : notif.unread}</span>}
            </button>
            {bell && (
              <div className="popup notif">
                <header>
                  <b>Notifikasi</b>
                  <button className="link" onClick={async () => { await api('/notifications/read-all', undefined, 'POST'); load(); }}>
                    Tandai semua dibaca
                  </button>
                </header>
                {notif.items.length === 0 && <p className="muted">Belum ada notifikasi.</p>}
                {notif.items.map((n) => (
                  <button key={n.id} className={`menu-item${n.isRead ? '' : ' unread'}`} onClick={() => open(n)}>
                    <span>{n.message}<br /><small>{new Date(n.createdAt).toLocaleString('id-ID')}</small></span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <NavLink to="/profil" className="profile">
            <Avatar id={user.id} name={user.name} version={user.avatarVersion} />
            <span className="who"><b>{user.name}</b><small>{ROLES[user.role]}</small></span>
          </NavLink>
        </div>
        <main>{children}</main>
      </div>
    </div>
  );
}
