import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, FileDown, Paperclip, X } from 'lucide-react';
import { api, fetchFile, Leave, User } from '../api';
import { confirmDialog, toast } from '../feedback';
import { exportLetter } from '../export';
import { Badge, formatDate, PageHeader, saveBlob, State, STATUS, useData } from '../ui';

export default function Detail({ user }: { user: User }) {
  const { id } = useParams();
  const { data, setData, error } = useData<Leave>(`/leaves/${id}`);
  const navigate = useNavigate();
  const warning = useLocation().state?.warning as string | undefined;
  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [commentError, setCommentError] = useState('');

  if (!data || String(data.id) !== id) return <State data={undefined} error={error} />;

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setActionError('');
    try {
      await work();
    } catch (err) {
      setActionError((err as Error).message);
    }
    setBusy(false);
  }

  async function act(action: 'approve' | 'reject' | 'cancel') {
    if (action === 'reject' && !comment.trim()) return setCommentError('Catatan wajib diisi jika menolak.');
    setCommentError('');
    const name = data!.user.name;
    const ok = await confirmDialog({
      approve: { title: 'Setujui pengajuan ini?', text: `Pengajuan cuti ${name} akan disetujui.`, yes: 'Setujui' },
      reject: { title: 'Tolak pengajuan ini?', text: `Pengajuan cuti ${name} akan ditolak.`, yes: 'Tolak', danger: true },
      cancel: { title: 'Batalkan pengajuan ini?', yes: 'Batalkan pengajuan', danger: true },
    }[action]);
    if (!ok) return;
    run(async () => {
      setData(await api<Leave>(`/leaves/${id}/${action}`, { comment }));
      toast(`Berhasil: pengajuan ${{ approve: 'disetujui', reject: 'ditolak', cancel: 'dibatalkan' }[action]}`);
    });
  }

  const own = data.userId === user.id;

  return (
    <>
      <button className="link back" onClick={() => navigate(-1)}><ArrowLeft size={16} />Kembali</button>
      <PageHeader title={`Pengajuan #${data.id}`} subtitle={`${data.user.name} · ${data.user.nip}`}>
        <Badge status={data.status} />
        {data.status === 'APPROVED' && (
          <button className="btn" disabled={busy} onClick={() => run(() => exportLetter(data))}><FileDown size={16} />Surat cuti (PDF)</button>
        )}
      </PageHeader>
      {warning && <p className="alert">Pengajuan tersimpan, tetapi lampiran gagal diunggah: {warning}</p>}
      {actionError && <p className="alert" role="alert">{actionError}</p>}
      <div className="split">
        <div>
          <section className="card">
            <dl>
              <dt>Jenis cuti</dt><dd>{data.leaveType.name}</dd>
              <dt>Tanggal</dt><dd>{formatDate(data.startDate)} – {formatDate(data.endDate)}</dd>
              <dt>Lama</dt><dd>{data.days} hari kerja</dd>
              <dt>Alasan</dt><dd>{data.reason}</dd>
              <dt>Lampiran</dt>
              <dd>
                {data.attachmentName ? (
                  <button className="link" onClick={() => run(async () => saveBlob(await fetchFile(`/leaves/${id}/attachment`), data.attachmentName!))}>
                    <Paperclip size={14} />{data.attachmentName}
                  </button>
                ) : 'Tidak ada'}
              </dd>
            </dl>
          </section>
          {data.canDecide && (
            <section className="card">
              <h2>Keputusan Anda</h2>
              <label>Catatan (wajib jika menolak)<textarea rows={3} maxLength={500} value={comment} aria-invalid={!!commentError}
                onChange={(e) => { setComment(e.target.value); setCommentError(''); }} /></label>
              {commentError && <p className="field-error" role="alert">{commentError}</p>}
              <div className="actions">
                <button className="btn success" disabled={busy} onClick={() => act('approve')}><Check size={16} />Setujui</button>
                <button className="btn danger" disabled={busy} onClick={() => act('reject')}><X size={16} />Tolak</button>
              </div>
            </section>
          )}
          {data.status === 'PENDING' && own && (
            <button className="btn danger" disabled={busy} onClick={() => act('cancel')}>Batalkan pengajuan</button>
          )}
        </div>
        <section className="card">
          <h2>Alur persetujuan</h2>
          <ol className="steps">
            {data.steps.map((s) => (
              <li key={s.id} className={s.status.toLowerCase()}>
                <b>{s.label}</b>
                <span>{s.status === 'PENDING' ? 'Menunggu keputusan' : STATUS[s.status]}</span>
                {s.decidedBy && <small>oleh {s.decidedBy.name}, {new Date(s.decidedAt!).toLocaleString('id-ID')}</small>}
                {s.comment && <small>Catatan: {s.comment}</small>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
