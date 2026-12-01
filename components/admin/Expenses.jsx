'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, fmt, L } from './shared';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });

export default function Expenses() {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ label: '', amount: '', spent_on: today() });
  const [err, setErr] = useState('');
  const load = useCallback(() => api('/api/admin/expenses').then(j => setList(j.expenses)).catch(e => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault(); setErr('');
    try { await api('/api/admin/expenses', { method: 'POST', body: JSON.stringify(f) }); setF({ label: '', amount: '', spent_on: today() }); await load(); }
    catch (e2) { setErr(e2.message); }
  }
  async function del(id) {
    if (!confirm('حذف هذا المصروف؟')) return;
    try { await api('/api/admin/expenses?id=' + id, { method: 'DELETE' }); await load(); } catch (e) { setErr(e.message); }
  }
  const month = list.filter(x => x.spent_on >= today().slice(0, 8) + '01').reduce((a, x) => a + x.amount, 0);

  return (
    <div className="space-y-5 max-w-3xl">
      <p className="text-sm text-gray-400">سجّل مصاريفك (إعلانات، تغليف، رواتب…) ليحسب لك <b className="text-gold-300">نظرة عامة</b> الربح الصافي الحقيقي.</p>
      <form onSubmit={add} className="glass rounded-2xl p-4 grid sm:grid-cols-4 gap-3 items-end">
        <div className="sm:col-span-2"><L t="البيان"><input className="field" required value={f.label} onChange={e => setF({ ...f, label: e.target.value })} placeholder="إعلانات فيسبوك" /></L></div>
        <L t="المبلغ (دج)"><input type="number" min="0" required className="field" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></L>
        <L t="التاريخ"><input type="date" className="field" value={f.spent_on} onChange={e => setF({ ...f, spent_on: e.target.value })} /></L>
        <button className="btn-gold rounded-xl px-6 py-2.5 sm:col-span-4">+ إضافة مصروف</button>
      </form>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="text-sm">مصاريف هذا الشهر: <b className="gold-text">{fmt(month)}</b></div>
      <div className="glass rounded-2xl divide-y divide-white/5">
        {list.map(x => (
          <div key={x.id} className="flex items-center gap-3 p-3 text-sm">
            <span className="text-gray-500 text-xs w-24" dir="ltr">{x.spent_on}</span>
            <span className="flex-1">{x.label}</span>
            <b>{fmt(x.amount)}</b>
            <button onClick={() => del(x.id)} className="text-red-400 px-2" aria-label="حذف">✕</button>
          </div>
        ))}
        {!list.length && <p className="p-6 text-center text-gray-500">لا مصاريف مسجّلة</p>}
      </div>
    </div>
  );
}
