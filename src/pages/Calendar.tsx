import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, PageHeader, State, STATUS, useData } from '../ui';

interface Entry { id: number | null; name: string; type: string; startDate: string; endDate: string; status: string }
interface Data { leaves: Entry[]; holidays: { date: string; name: string }[] }

const pad = (n: number) => String(n).padStart(2, '0');

export default function Calendar() {
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState('');
  const navigate = useNavigate();
  const month = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}`;
  const { data, error } = useData<Data>(`/calendar?month=${month}`);
  const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const offset = (cursor.getDay() + 6) % 7; // minggu dimulai hari Senin

  const today = new Date().toLocaleDateString('en-CA');
  const move = (n: number) => {
    setSelected('');
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
  };
  const on = (date: string) => data?.leaves.filter((l) => l.startDate <= date && l.endDate >= date) ?? [];
  const holiday = (date: string) => data?.holidays.find((h) => h.date === date);
  const chip = (l: Entry, i: number) => (
    <button key={i} className={`chip ${l.status.toLowerCase()}`} disabled={!l.id} title={`${l.name} - ${l.type}`}
      onClick={(e) => { e.stopPropagation(); navigate(`/cuti/${l.id}`); }}>
      {l.name}
    </button>
  );

  return (
    <>
      <PageHeader title="Kalender Cuti" subtitle="Jadwal cuti Anda dan tim">
        <button className="icon-btn" aria-label="Bulan sebelumnya" onClick={() => move(-1)}><ChevronLeft /></button>
        <b className="month">{cursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</b>
        <button className="icon-btn" aria-label="Bulan berikutnya" onClick={() => move(1)}><ChevronRight /></button>
      </PageHeader>
      {error && <State data={data} error={error} />}
      <section className="card">
        <div className="calendar">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <b key={d}>{d}</b>)}
          {Array.from({ length: offset }, (_, i) => <div key={`x${i}`} />)}
          {Array.from({ length: total }, (_, i) => {
            const date = `${month}-${pad(i + 1)}`;
            const h = holiday(date);
            const weekend = (offset + i) % 7 >= 5;
            return (
              <div key={date} className={`day${h || weekend ? ' off' : ''}${selected === date ? ' selected' : ''}${date === today ? ' today' : ''}`}
                onClick={() => setSelected(date)}>
                <button className="day-number" aria-current={date === today ? 'date' : undefined} onClick={() => setSelected(date)}>{i + 1}</button>
                {h && <small>{h.name}</small>}
                {/* Cuti tidak ditampilkan di hari libur karena tidak dihitung. */}
                {!h && !weekend && on(date).map(chip)}
              </div>
            );
          })}
        </div>
        <div className="legend">
          <span><i className="pending" />Menunggu</span>
          <span><i className="approved" />Disetujui</span>
        </div>
      </section>
      {selected && (
        <section className="card">
          <h2>{formatDate(selected)}</h2>
          {holiday(selected) && <p>Hari libur: {holiday(selected)!.name}</p>}
          {on(selected).length === 0 && <p className="muted">Tidak ada pegawai cuti.</p>}
          {on(selected).map((l, i) => (
            <button key={i} className="menu-item" disabled={!l.id} onClick={() => navigate(`/cuti/${l.id}`)}>
              <span><b>{l.name}</b> · {l.type} · {formatDate(l.startDate)} – {formatDate(l.endDate)} · {STATUS[l.status]}</span>
            </button>
          ))}
        </section>
      )}
    </>
  );
}
