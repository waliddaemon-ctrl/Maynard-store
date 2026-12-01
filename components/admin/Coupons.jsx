'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, fmt, L } from './shared';

const empty = { code: '', kind: 'percent', value: 10, min_total: 0, max_uses: 0, expires_at: '', is_active: true };

export default function Coupons() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(empty);
  const [err, setErr] = useState('');
  const load = useCallback(async () => { try { setList((await api('/api/admin/coupons')).coupons); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));

  async function save(e) {
    e.preventDefault(); setErr('');
    try { await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(f) }); setF(empty); load(); } catch (e2) { setErr(e2.message); }
  }
  const toggle = c => api('/api/admin/coupons', { method: 'POST', body: JSON.stringify({ ...c, expires_at: c.expires_at, is_active: !c.is_active }) }).then(load).catch(e => setErr(e.message));
  const del = c => confirm(`حذف الكود ${c.code}؟`) && api('/api/admin/coupons?id=' + c.id, { method: 'DELETE' }).then(load).catch(e => setErr(e.message));

  return (
    <div className="space-y-6 max-w-4xl">
      <form onSubmit={save} className="glass rounded-3xl p-5 grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
        <div className="col-span-2"><L t="الكود (إنجليزي)"><input dir="ltr" className="field uppercase" required value={f.code} onChange={e => set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} placeholder="WELCOME10" /></L></div>
        <L t="النوع"><select className="field" value={f.kind} onChange={e => set('kind', e.target.value)}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></L>
        <L t="القيمة"><input type="number" min="1" className="field" required value={f.value} onChange={e => set('value', e.target.value)} /></L>
        <L t="حد أدنى للطلب"><input type="number" min="0" className="field" value={f.min_total} onChange={e => set('min_total', e.target.value)} /></L>
        <L t="أقصى استعمالات (0 = ∞)"><input type="number" min="0" className="field" value={f.max_uses} onChange={e => set('max_uses', e.target.value)} /></L>
        <div className="col-span-2"><L t="ينتهي في (اختياري)"><input type="date" className="field" value={f.expires_at} onChange={e => set('expires_at', e.target.value)} /></L></div>
        <button className="btn-gold rounded-xl py-3 col-span-2 md:col-span-1">+ إضافة</button>
      </form>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="grid gap-3">
        {list.map(c => (
          <div key={c.id} className={`glass rounded-2xl p-4 flex flex-wrap items-center gap-4 ${c.is_active ? '' : 'opacity-50'}`}>
            <div className="font-bold text-gold-300 text-lg" dir="ltr">{c.code}</div>
            <div className="text-sm">{c.kind === 'percent' ? `${c.value}%` : fmt(c.value)}</div>
            <div className="text-xs text-gray-400 flex-1">استُعمل {c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''} مرة{c.min_total ? ` • حد أدنى ${fmt(c.min_total)}` : ''}{c.expires_at ? ` • حتى ${new Date(c.expires_at).toLocaleDateString('ar-DZ')}` : ''}</div>
            <button className="btn-ghost" onClick={() => toggle(c)}>{c.is_active ? 'إيقاف' : 'تفعيل'}</button>
            <button className="btn-ghost !border-red-500/40 !text-red-300" onClick={() => del(c)}>حذف</button>
          </div>
        ))}
        {!list.length && <p className="text-gray-500">لا توجد أكواد بعد. جرّب كوداً ترحيبياً مثل WELCOME10.</p>}
      </div>
    </div>
  );
}
