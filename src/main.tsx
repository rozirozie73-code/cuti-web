import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, token, User } from './api';
import Layout from './Layout';
import Calendar from './pages/Calendar';
import Detail from './pages/Detail';
import History from './pages/History';
import Home from './pages/Home';
import Inbox from './pages/Inbox';
import Login from './pages/Login';
import Manage from './pages/Manage';
import NewLeave from './pages/NewLeave';
import Profile from './pages/Profile';
import Report from './pages/Report';
import { isHr, Skeleton } from './ui';
import { Feedback } from './feedback';
import './style.css';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(!!token.get());
  const navigate = useNavigate();

  // Judul tab browser mengikuti halaman.
  const { pathname } = useLocation();
  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Dashboard', '/ajukan': 'Ajukan Cuti', '/riwayat': 'Riwayat', '/persetujuan': 'Persetujuan',
      '/kalender': 'Kalender', '/laporan': 'Laporan', '/profil': 'Profil',
      '/kelola/pegawai': 'Pegawai', '/kelola/jenis-cuti': 'Jenis Cuti', '/kelola/hari-libur': 'Hari Libur',
    };
    const title = !user ? 'Login' : pathname.startsWith('/cuti/') ? 'Detail Cuti' : titles[pathname];
    document.title = `${title ?? 'Dashboard'} - SiCuti`;
  }, [pathname, user]);

  // Saat halaman di-refresh, ambil kembali data user dari token.
  useEffect(() => {
    if (!token.get()) return;
    api<User>('/auth/me').then(setUser).catch(() => token.clear()).finally(() => setChecking(false));
  }, []);

  async function logout() {
    await api('/auth/logout', undefined, 'POST').catch(() => {});
    token.clear();
    setUser(null);
    navigate('/');
  }

  if (checking) return <Skeleton />;
  if (!user) return <Login onLogin={(u) => { setUser(u); navigate('/'); }} />;

  return (
    <Layout user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Home user={user} />} />
        <Route path="/ajukan" element={<NewLeave />} />
        <Route path="/riwayat" element={<History />} />
        <Route path="/cuti/:id" element={<Detail user={user} />} />
        <Route path="/persetujuan" element={<Inbox />} />
        <Route path="/kalender" element={<Calendar />} />
        {user.role !== 'EMPLOYEE' && <Route path="/laporan" element={<Report user={user} />} />}
        <Route path="/profil" element={<Profile user={user} onChange={setUser} />} />
        {isHr(user.role) && <Route path="/kelola/:tab" element={<Manage actor={user} />} />}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Feedback />
    </BrowserRouter>
  </StrictMode>,
);
