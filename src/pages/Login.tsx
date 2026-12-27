import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, UserRound } from 'lucide-react';
import { api, token, User } from '../api';

export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ token: string; user: User }>('/auth/login', { nip, password });
      token.set(res.token);
      onLogin(res.user);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login-hero">
        <img src="/logo.svg" alt="Logo SiCuti" />
        <h1>SiCuti</h1>
        <p>Pengajuan, persetujuan, dan laporan cuti pegawai dalam satu tempat.</p>
      </section>
      <section className="login-form">
        <form onSubmit={submit}>
          <h2>Masuk ke akun Anda</h2>
          <label>NIP
            <span className="input-icon">
              <UserRound size={18} />
              <input value={nip} onChange={(e) => setNip(e.target.value)} placeholder="Masukkan NIP" required autoFocus autoComplete="username" />
            </span>
          </label>
          <label htmlFor="password">Password</label>
          <div className="password">
            <span className="input-icon">
              <Lock size={18} />
            <input id="password" type={show ? 'text' : 'password'} value={password} required autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password" />
            </span>
            <button type="button" className="icon-btn" aria-label="Tampilkan sandi" onClick={() => setShow(!show)}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <p className="alert" role="alert">{error}</p>}
          <button className="btn" disabled={busy}><LogIn size={16} />{busy ? 'Memproses…' : 'Masuk'}</button>
        </form>
      </section>
    </main>
  );
}
