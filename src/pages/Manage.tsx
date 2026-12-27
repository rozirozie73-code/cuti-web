import { FormEvent, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, LeaveType, Role, User } from '../api';
import { confirmDialog, Pager, toast, usePaged } from '../feedback';
import { Empty, formatDate, PageHeader, ROLES, State, useData } from '../ui';

export default function Manage({ actor }: { actor: User }) {
  const { tab } = useParams();
  if (tab === 'jenis-cuti') return <LeaveTypes />;
  if (tab === 'hari-libur') return <Holidays />;
  return <Employees actor={actor} />;
}

/** Simpan data lalu muat ulang tabel; pesan error ditampilkan di form. */
function useSave(done: () => void) {
  const [error, setError] = useState('');
  const busy = useRef(false); // mencegah simpan ganda karena klik dua kali
  const [saving, setSaving] = useState(false);
  const save = async (path: string, body?: unknown, method = 'POST') => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await api(path, body, method);
      done();
      toast(method === 'DELETE' ? 'Berhasil dihapus' : 'Berhasil disimpan');
    } catch (e) {
      setError((e as Error).message);
    }
    busy.current = false;
    setSaving(false);
  };
  return { error, setError, save, saving };
}

function Modal({ title, onClose, onSubmit, error, saving, children }: {
  saving: boolean;
  title: string; onClose: () => void; onSubmit: () => void; error: string; children: React.ReactNode;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="modal-bg">
      <form className="card modal" onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit(); }}>
        <div className="card-head"><h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Tutup" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
      </form>
    </div>
  );
}

interface UserForm {
  id?: number; nip: string; name: string; department: string; role: Role;
  supervisorId: number | null; active: boolean; password?: string;
}

function Employees({ actor }: { actor: User }) {
  const users = useData<User[]>('/users');
  const [form, setForm] = useState<UserForm>();
  const [search, setSearch] = useState('');
  const { error, setError, save, saving } = useSave(() => { setForm(undefined); users.reload(); });
  const canEdit = (role: Role) => actor.role === 'HR_DIRECTOR' || (role !== 'HR' && role !== 'HR_DIRECTOR');
  const open = (u?: User) => {
    setError('');
    setForm(u
      ? { id: u.id, nip: u.nip, name: u.name, department: u.department, role: u.role, supervisorId: u.supervisorId, active: u.active }
      : { nip: '', name: '', department: '', role: 'EMPLOYEE', supervisorId: null, active: true });
  };
  const submit = () => {
    const { id, password, ...rest } = form!;
    save(id ? `/users/${id}` : '/users', { ...rest, ...(password ? { password } : {}) }, id ? 'PUT' : 'POST');
  };
  const set = (patch: Partial<UserForm>) => setForm({ ...form!, ...patch });
  const rows = users.data?.filter((u) => `${u.nip} ${u.name} ${u.department}`.toLowerCase().includes(search.toLowerCase()));
  const pager = usePaged(rows ?? [], search);

  return (
    <>
      <PageHeader title="Data Pegawai" subtitle="Atasan menentukan jalur persetujuan">
        <button className="btn" onClick={() => open()}><Plus size={16} />Tambah pegawai</button>
      </PageHeader>
      <section className="card">
        <label className="search">Cari<input placeholder="Nama, NIP, departemen" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <State {...users} />
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Pegawai</th><th>Departemen</th><th>Jabatan</th><th>Atasan</th><th>Status</th><th /></tr></thead>
            <tbody>
              {pager.items.map((u) => (
                <tr key={u.id} className={canEdit(u.role) ? 'clickable' : ''} onClick={() => canEdit(u.role) && open(u)}>
                  <td data-label="Pegawai"><div><b>{u.name}</b><br /><small>{u.nip}</small></div></td>
                  <td data-label="Departemen">{u.department}</td>
                  <td data-label="Jabatan">{ROLES[u.role]}</td>
                  <td data-label="Atasan">{users.data!.find((s) => s.id === u.supervisorId)?.name ?? '-'}</td>
                  <td data-label="Status"><span className={`badge ${u.active ? 'approved' : ''}`}>{u.active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>{canEdit(u.role) && <button className="icon-btn" aria-label={`Ubah ${u.name}`}><Pencil size={15} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager {...pager} />
        {rows?.length === 0 && <Empty text="Pegawai tidak ditemukan." />}
      </section>
      {form && (
        <Modal title={form.id ? 'Ubah pegawai' : 'Tambah pegawai'} saving={saving} error={error} onClose={() => setForm(undefined)} onSubmit={submit}>
          <div className="row">
            <label>NIP<input required value={form.nip} onChange={(e) => set({ nip: e.target.value })} /></label>
            <label>Nama<input required value={form.name} onChange={(e) => set({ name: e.target.value })} /></label>
          </div>
          <div className="row">
            <label>Departemen<input required value={form.department} onChange={(e) => set({ department: e.target.value })} /></label>
            <label>Jabatan
              <select value={form.role} onChange={(e) => set({ role: e.target.value as Role })}>
                {(Object.keys(ROLES) as Role[]).filter(canEdit).map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}
              </select>
            </label>
          </div>
          <label>Atasan langsung
            <select value={form.supervisorId ?? ''} onChange={(e) => set({ supervisorId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Tidak ada</option>
              {users.data!.filter((u) => u.id !== form.id && u.active).map((u) => <option key={u.id} value={u.id}>{u.name} ({ROLES[u.role]})</option>)}
            </select>
          </label>
          <label>{form.id ? 'Password baru (kosongkan jika tetap)' : 'Password (minimal 8 karakter)'}
            <input type="password" autoComplete="new-password" required={!form.id} value={form.password ?? ''} onChange={(e) => set({ password: e.target.value })} />
          </label>
          <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />Akun aktif</label>
        </Modal>
      )}
    </>
  );
}

function LeaveTypes() {
  const types = useData<LeaveType[]>('/leave-types');
  const [form, setForm] = useState<Omit<LeaveType, 'id'> & { id?: number }>();
  const { error, setError, save, saving } = useSave(() => { setForm(undefined); types.reload(); });
  const open = (t?: LeaveType) => { setError(''); setForm(t ?? { name: '', yearlyQuota: null, active: true }); };
  const submit = () => {
    const { id, ...body } = form!;
    save(id ? `/leave-types/${id}` : '/leave-types', body, id ? 'PUT' : 'POST');
  };

  return (
    <>
      <PageHeader title="Jenis Cuti" subtitle="Atur jatah hari per tahun">
        <button className="btn" onClick={() => open()}><Plus size={16} />Tambah jenis</button>
      </PageHeader>
      <section className="card">
        <State {...types} />
        <div className="scroll"><table className="stack">
          <thead><tr><th>Nama</th><th>Jatah per tahun</th><th>Status</th><th /></tr></thead>
          <tbody>
            {types.data?.map((t) => (
              <tr key={t.id} className="clickable" onClick={() => open(t)}>
                <td data-label="Nama"><b>{t.name}</b></td>
                <td data-label="Jatah">{t.yearlyQuota === null ? 'Tidak dibatasi' : `${t.yearlyQuota} hari`}</td>
                <td data-label="Status"><span className={`badge ${t.active ? 'approved' : ''}`}>{t.active ? 'Aktif' : 'Nonaktif'}</span></td>
                <td><button className="icon-btn" aria-label={`Ubah ${t.name}`}><Pencil size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
      {form && (
        <Modal title={form.id ? 'Ubah jenis cuti' : 'Tambah jenis cuti'} saving={saving} error={error} onClose={() => setForm(undefined)} onSubmit={submit}>
          <label>Nama<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Jatah hari per tahun (kosong = tidak dibatasi)
            <input type="number" min={0} max={366} value={form.yearlyQuota ?? ''}
              onChange={(e) => setForm({ ...form, yearlyQuota: e.target.value === '' ? null : Number(e.target.value) })} />
          </label>
          <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />Bisa dipilih pegawai</label>
        </Modal>
      )}
    </>
  );
}

function Holidays() {
  const holidays = useData<{ date: string; name: string }[]>('/holidays');
  const [form, setForm] = useState({ date: '', name: '' });
  const { error, save, saving } = useSave(() => { setForm({ date: '', name: '' }); holidays.reload(); });

  return (
    <>
      <PageHeader title="Hari Libur" subtitle="Berlaku untuk pengajuan baru; pengajuan lama tidak dihitung ulang" />
      <form className="card" onSubmit={(e) => { e.preventDefault(); save('/holidays', form); }}>
        <div className="inline-form">
          <label>Tanggal<input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label>Nama libur<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <button className="btn" disabled={saving}><Plus size={16} />{saving ? 'Menyimpan…' : 'Tambah libur'}</button>
        </div>
        {error && <p className="alert">{error}</p>}
      </form>
      <section className="card">
        <State {...holidays} />
        <div className="scroll"><table className="stack">
          <thead><tr><th>Tanggal</th><th>Nama</th><th /></tr></thead>
          <tbody>
            {holidays.data?.map((h) => (
              <tr key={h.date}>
                <td data-label="Tanggal">{formatDate(h.date)}</td><td data-label="Nama">{h.name}</td>
                <td><button className="icon-btn" aria-label={`Hapus ${h.name}`}
                  onClick={async () => await confirmDialog({ title: `Hapus ${h.name}?`, yes: 'Hapus', danger: true })
                    && save(`/holidays/${h.date}`, undefined, 'DELETE')}><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </>
  );
}
