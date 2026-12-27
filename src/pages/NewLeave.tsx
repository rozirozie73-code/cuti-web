import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';
import { api, Leave, LeaveType } from '../api';
import { toast } from '../feedback';
import { PageHeader, State, useData } from '../ui';

interface Preview {
  days: number;
  yearlyDays: Record<string, number>;
  approvers: { label: string; name: string }[];
}

export default function NewLeave() {
  const types = useData<LeaveType[]>('/leave-types');
  const navigate = useNavigate();
  const [form, setForm] = useState({ leaveTypeId: '', startDate: '', endDate: '', reason: '' });
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [previewError, setPreviewError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState('');
  const { leaveTypeId, startDate, endDate } = form;

  useEffect(() => {
    setPreview(undefined);
    setPreviewError('');
    if (!leaveTypeId || !startDate || !endDate) return;
    let stale = false;
    const timer = setTimeout(() => {
      api<Preview>('/leaves/preview', { leaveTypeId: Number(leaveTypeId), startDate, endDate })
        .then((p) => !stale && setPreview(p))
        .catch((e: Error) => !stale && setPreviewError(e.message));
    }, 300);
    return () => { stale = true; clearTimeout(timer); };
  }, [leaveTypeId, startDate, endDate]);

  const bind = (name: keyof typeof form) => ({
    value: form[name],
    required: true,
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (fileError) return;
    setBusy(true);
    setError('');
    try {
      const created = await api<Leave>('/leaves', { ...form, leaveTypeId: Number(form.leaveTypeId) });
      let warning = '';
      if (file) {
        const data = new FormData();
        data.append('file', file);
        await api(`/leaves/${created.id}/attachment`, data).catch((err: Error) => (warning = err.message));
      }
      toast('Berhasil: pengajuan cuti terkirim');
      navigate(`/cuti/${created.id}`, { state: { warning } });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Ajukan Cuti" subtitle="Sabtu, Minggu, dan hari libur tidak dihitung" />
      <State {...types} />
      <div className="split">
        <form className="card" onSubmit={submit}>
          <label>Jenis cuti
            <select {...bind('leaveTypeId')}>
              <option value="">Pilih jenis cuti</option>
              {types.data?.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <div className="row">
            <label>Tanggal mulai<input type="date" {...bind('startDate')} /></label>
            <label>Tanggal selesai<input type="date" {...bind('endDate')} min={form.startDate} /></label>
          </div>
          <label>Alasan<textarea rows={4} maxLength={500} {...bind('reason')} /></label>
          <label>Lampiran (opsional, PDF/JPG/PNG, maksimal 2 MB)
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-invalid={!!fileError}
              onChange={(e) => {
                const picked = e.target.files?.[0];
                setFile(picked);
                setFileError(picked && picked.size > 2 * 1024 * 1024 ? 'Ukuran lampiran maksimal 2 MB. Pilih file yang lebih kecil.' : '');
              }} />
          </label>
          {fileError && <p className="field-error" role="alert">{fileError}</p>}
          {error && <p className="alert" role="alert">{error}</p>}
          <button className="btn" disabled={busy || !!previewError || !!fileError}><Send size={16} />{busy ? 'Mengirim…' : 'Kirim pengajuan'}</button>
        </form>
        <aside className="card">
          <h2>Ringkasan</h2>
          {previewError && <p className="alert">{previewError}</p>}
          {!preview && !previewError && <p className="muted">Pilih jenis cuti dan tanggal untuk melihat jumlah hari serta alur persetujuan.</p>}
          {preview && (
            <>
              <p className="big">{preview.days} <small>hari kerja</small></p>
              {Object.keys(preview.yearlyDays).length > 1 && (
                <p className="info">
                  Cuti lintas tahun: {Object.entries(preview.yearlyDays).map(([y, d]) => `${d} hari di ${y}`).join(', ')}.
                  Saldo tiap tahun dipotong terpisah.
                </p>
              )}
              <ol className="steps">
                {preview.approvers.map((a) => <li key={a.label}><b>{a.label}</b><span>{a.name}</span></li>)}
              </ol>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
