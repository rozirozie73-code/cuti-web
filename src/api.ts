// Memakai alamat yang sama dengan web (diteruskan oleh Vite), sehingga bisa dibuka dari HP.
const BASE = import.meta.env.VITE_API_BASE ?? '/api';

export type Role = 'EMPLOYEE' | 'SUPERVISOR' | 'MANAGER' | 'DIVISION_HEAD' | 'HR' | 'HR_DIRECTOR';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface User {
  id: number; nip: string; name: string; department: string; role: Role;
  supervisorId: number | null; active: boolean; avatarVersion: number;
}
export interface LeaveType { id: number; name: string; yearlyQuota: number | null; active: boolean }
export interface Balance { leaveTypeId: number; name: string; year: number; quota: number; used: number; remaining: number }
export interface Step {
  id: number; level: number; label: string; comment: string | null; decidedAt: string | null;
  status: 'WAITING' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED';
  decidedBy: User | null;
}
export interface Leave {
  id: number; userId: number; user: User; leaveTypeId: number; leaveType: LeaveType; startDate: string; endDate: string;
  days: number; reason: string; yearlyDays: Record<string, number> | null; attachmentName: string | null; status: LeaveStatus; createdAt: string; steps: Step[]; canDecide?: boolean;
}
export interface Report {
  summary: { total: number; approvedDays: number; byStatus: Record<LeaveStatus, number> };
  rows: Omit<Leave, 'steps'>[];
}

export const token = {
  get: () => sessionStorage.getItem('token'),
  set: (v: string) => sessionStorage.setItem('token', v),
  clear: () => sessionStorage.removeItem('token'),
};

async function send(path: string, init: RequestInit) {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { ...init.headers, ...(token.get() ? { Authorization: `Bearer ${token.get()}` } : {}) },
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan API sudah berjalan.');
  }
  if (res.status === 401 && path !== '/auth/login') {
    token.clear();
    window.location.assign('/');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const message = res.status === 413 ? 'Ukuran file maksimal 2 MB' : (data?.message ?? 'Terjadi kesalahan');
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }
  return res;
}

export async function api<T>(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await send(path, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : {},
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  return (res.status === 204 || res.headers.get('content-length') === '0' ? null : await res.json()) as T;
}

export const fetchFile = async (path: string) => (await send(path, {})).blob();
