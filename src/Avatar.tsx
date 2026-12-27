import { useEffect, useState } from 'react';
import { fetchFile } from './api';

/** Foto profil; jika belum ada, menampilkan huruf awal nama. */
export default function Avatar({ id, name, version, size = 34 }: { id: number; name: string; version: number; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let url = '';
    let stale = false;
    setSrc('');
    if (version) {
      fetchFile(`/auth/avatar/${id}?v=${version}`)
        .then((blob) => {
          if (stale) return;
          url = URL.createObjectURL(blob);
          setSrc(url);
        })
        .catch(() => {});
    }
    return () => { stale = true; if (url) URL.revokeObjectURL(url); };
  }, [id, version]);

  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {src ? <img src={src} alt={name} /> : name.charAt(0)}
    </span>
  );
}
