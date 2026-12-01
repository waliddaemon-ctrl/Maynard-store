'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { router.replace('/admin'); router.refresh(); return; }
    setErr(j.error || 'تعذّر تسجيل الدخول');
    setBusy(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="glass rounded-3xl p-8 w-full max-w-sm space-y-5">
        <div className="text-center">
          <div className="text-5xl mb-2">🔐</div>
          <h1 className="font-kufi text-2xl gold-text">لوحة التحكم</h1>
        </div>
        <input type="password" autoFocus autoComplete="current-password" className="field" placeholder="كلمة المرور" value={pw} onChange={e => setPw(e.target.value)} />
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        <button disabled={busy || !pw} className="btn-gold w-full rounded-xl py-3">{busy ? '...' : 'دخول'}</button>
      </form>
    </main>
  );
}
