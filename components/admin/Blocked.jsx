'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './shared';

export default function Blocked() {
  const [list, setList] = useState([]);
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const load = useCallback(async () => { try { setList((await api('/api/admin/blocked')).blocked); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault(); setErr('');
    try { await api('/api/admin/blocked', { method: 'POST', body: JSON.stringify({ phone, reason }) }); setPhone(''); setReason(''); load(); } catch (e2) { setErr(e2.message); }
  }
  const del = p => api('/api/admin/blocked?phone=' + p, { method: 'DELETE' }).then(load).catch(e => setErr(e.message));

  return (
    <div className="space-y-5 max-w-2xl">
      <p className="text-sm text-gray-400 leading-7">الأرقام المحظورة لا تستطيع إرسال أي طلب (للزبائن الذين يرفضون الاستلام أو يرسلون طلبات وهمية).</p>
      <form onSubmit={add} className="glass rounded-2xl p-4 flex flex-wrap gap-3">
        <input dir="ltr" className="field !w-44" placeholder="05XXXXXXXX" inputMode="numeric" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} />
        <input className="field !w-auto flex-1 min-w-[160px]" placeholder="السبب (اختياري)" value={reason} onChange={e => setReason(e.target.value)} />
        <button className="btn-gold rounded-xl px-6">حظر</button>
      </form>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      {list.map(b => (
        <div key={b.phone} className="glass rounded-xl p-3 flex items-center gap-4">
          <span dir="ltr" className="font-bold">{b.phone}</span><span className="text-sm text-gray-400 flex-1">{b.reason}</span>
          <button className="btn-ghost" onClick={() => del(b.phone)}>رفع الحظر</button>
        </div>
      ))}
      {!list.length && <p className="text-gray-500">القائمة فارغة.</p>}
    </div>
  );
}
