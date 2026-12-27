import { useEffect, useRef, useState } from 'react';

/* Notifikasi "berhasil" di pojok layar */
export const toast = (text: string) => window.dispatchEvent(new CustomEvent('toast', { detail: text }));

/* Kotak konfirmasi pengganti confirm() bawaan browser */
interface Ask { title: string; text?: string; yes: string; danger?: boolean }
let openDialog: (ask: Ask, done: (ok: boolean) => void) => void;
export const confirmDialog = (ask: Ask) => new Promise<boolean>((done) => openDialog(ask, done));

export function Feedback() {
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [ask, setAsk] = useState<Ask & { done: (ok: boolean) => void }>();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    openDialog = (a, done) => setAsk({ ...a, done });
    const add = (e: Event) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list, { id, text: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
    };
    window.addEventListener('toast', add);
    return () => window.removeEventListener('toast', add);
  }, []);
  useEffect(() => { if (ask) dialog.current?.showModal(); }, [ask]);

  const answer = (ok: boolean) => { ask?.done(ok); setAsk(undefined); };

  return (
    <>
      <div className="toasts" role="status">{toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}</div>
      {ask && (
        <dialog ref={dialog} className="confirm" onCancel={(e) => { e.preventDefault(); answer(false); }}>
          <h2>{ask.title}</h2>
          {ask.text && <p className="muted">{ask.text}</p>}
          <div className="actions">
            <button className="btn ghost" autoFocus onClick={() => answer(false)}>Kembali</button>
            <button className={`btn${ask.danger ? ' danger' : ''}`} onClick={() => answer(true)}>{ask.yes}</button>
          </div>
        </dialog>
      )}
    </>
  );
}

/* Menutup menu saat klik di luar atau menekan Esc */
export function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', click);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', click); document.removeEventListener('keydown', key); };
  }, [open, close]);
  return ref;
}

/* Pembagian 10 baris per halaman; kembali ke halaman 1 saat filter berubah */
export function usePaged<T>(rows: T[], resetKey: string, size = 10) {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = state.key === resetKey ? Math.min(state.page, pages) : 1;
  const setPage = (p: number) => setState({ key: resetKey, page: p });
  return { items: rows.slice((page - 1) * size, page * size), page, pages, total: rows.length, setPage };
}

export function Pager({ page, pages, total, setPage }: { page: number; pages: number; total: number; setPage: (p: number) => void }) {
  if (pages < 2) return null;
  return (
    <div className="pager">
      <small>Halaman {page} dari {pages} ({total} data)</small>
      <button type="button" className="btn ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
      <button type="button" className="btn ghost" disabled={page === pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
    </div>
  );
}
