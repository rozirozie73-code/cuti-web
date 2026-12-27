import { Leave } from '../api';
import { LeaveTable, PageHeader, State, useData } from '../ui';

export default function Inbox() {
  const inbox = useData<Leave[]>('/leaves/inbox');
  return (
    <>
      <PageHeader title="Perlu Persetujuan" subtitle="Klik baris untuk melihat detail dan memberi keputusan" />
      <section className="card">
        <State {...inbox} />
        {inbox.data && <LeaveTable rows={inbox.data} showName empty="Tidak ada pengajuan yang menunggu keputusan Anda." />}
      </section>
    </>
  );
}
