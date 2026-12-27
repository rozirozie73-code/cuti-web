import { FormEvent, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import Avatar from '../Avatar';
import { api, token, User } from '../api';
import { confirmDialog, toast } from '../feedback';
import { PageHeader, ROLES } from '../ui';

/** Memotong foto menjadi persegi 320px agar ringan disimpan. */
async function toSquare(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 320;
  canvas.getContext('2d')!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 320, 320);
  return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.85));
}

export default function Profile({ user, onChange }: { user: User; onChange: (u: User) => void }) {
  const [photoError, setPhotoError] = useState('');
  const [busy, setBusy] = useState(false);

  async function upload(file?: File) {
    if (!file) return;
    setPhotoError('');
    setBusy(true);
    try {
      const data = new FormData();
      data.append('file', await toSquare(file).catch(() => { throw new Error('File bukan gambar yang valid'); }), 'foto.jpg');
      const res = await api<{ avatarVersion: number }>('/auth/avatar', data);
      onChange({ ...user, avatarVersion: res.avatarVersion });
      toast('Berhasil: foto profil disimpan');
    } catch (e) {
      setPhotoError((e as Error).message);
    }
    setBusy(false);
  }

  async function remove() {
    if (!(await confirmDialog({ title: 'Hapus foto profil?', yes: 'Hapus', danger: true }))) return;
    setPhotoError('');
    try {
      await api('/auth/avatar', undefined, 'DELETE');
      onChange({ ...user, avatarVersion: 0 });
      toast('Berhasil: foto profil dihapus');
    } catch (e) {
      setPhotoError((e as Error).message);
    }
  }

  const empty = { oldPassword: '', newPassword: '', repeat: '' };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState({ ok: false, text: '' });

  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.newPassword !== form.repeat) return setMessage({ ok: false, text: 'Ulangi password tidak sama' });
    setSaving(true);
    try {
      const res = await api<{ token: string }>('/auth/password', { oldPassword: form.oldPassword, newPassword: form.newPassword });
      token.set(res.token);
      setForm(empty);
      setMessage({ ok: false, text: '' });
      toast('Berhasil: password diganti');
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    }
    setSaving(false);
  }

  const field = (name: keyof typeof form, label: string) => (
    <label>{label}
      <input type="password" required value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </label>
  );

  return (
    <>
      <PageHeader title="Profil Saya" />
      <div className="split">
        <section className="card">
          <div className="photo">
            <Avatar id={user.id} name={user.name} version={user.avatarVersion} size={112} />
            <div className="actions">
              <label className="btn">
                <Camera size={16} />{busy ? 'Mengunggah…' : 'Pilih foto'}
                <input type="file" accept="image/jpeg,image/png" hidden disabled={busy}
                  onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {user.avatarVersion > 0 && <button type="button" className="btn ghost" onClick={remove}><Trash2 size={16} />Hapus</button>}
            </div>
            <small>JPG atau PNG. Foto otomatis dipotong persegi.</small>
            {photoError && <p className="alert">{photoError}</p>}
          </div>
          <dl>
            <dt>Nama</dt><dd>{user.name}</dd>
            <dt>NIP</dt><dd>{user.nip}</dd>
            <dt>Departemen</dt><dd>{user.department}</dd>
            <dt>Jabatan</dt><dd>{ROLES[user.role]}</dd>
          </dl>
        </section>
        <form className="card" onSubmit={submit}>
          <h2>Ganti password</h2>
          {field('oldPassword', 'Password lama')}
          {field('newPassword', 'Password baru (minimal 8 karakter)')}
          {field('repeat', 'Ulangi password baru')}
          {message.text && <p className={message.ok ? 'info' : 'alert'}>{message.text}</p>}
          <button className="btn" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan password'}</button>
        </form>
      </div>
    </>
  );
}
