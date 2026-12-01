'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, fmt, waOf, STATUS } from './shared';

export default function Orders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [data, setData] = useState({ orders: [], counts: {} });
  const [sel, setSel] = useState([]);
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (status) sp.set('status', status);
      if (q.trim()) sp.set('q', q.trim());
      setData(await api('/api/admin/orders?' + sp)); setErr('');
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }, [status, q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const patchLocal = (id, p) => setData(d => ({ ...d, orders: d.orders.map(o => (o.id === id ? { ...o, ...p } : o)) }));
  async function update(id, patch) {
    try { await api('/api/admin/orders', { method: 'PATCH', body: JSON.stringify({ id, ...patch }) }); patchLocal(id, patch); }
    catch (e) { setErr(e.message); }
  }
  async function block(o) {
    if (!confirm(`حظر الرقم ${o.phone}؟ لن يتمكن من إرسال طلبات جديدة.`)) return;
    try { await api('/api/admin/blocked', { method: 'POST', body: JSON.stringify({ phone: o.phone, reason: `طلب ${o.ref}` }) }); setData(d => ({ ...d, orders: d.orders.map(x => (x.phone === o.phone ? { ...x, _blocked: true } : x)) })); }
    catch (e) { setErr(e.message); }
  }
  const exportUrl = (company, format) => {
    const sp = new URLSearchParams({ company, format });
    if (sel.length) sp.set('ids', sel.join(','));
    else if (status) sp.set('status', status);
    return '/api/admin/export?' + sp;
  };
  const toggle = id => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const allSel = data.orders.length > 0 && sel.length === data.orders.length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 md:grid-cols-7 gap-2">
        {[['', 'الكل', data.counts.all], ...Object.entries(STATUS).map(([k, v]) => [k, v[0], data.counts[k]])].map(([k, l, n]) => (
          <button key={k} onClick={() => { setStatus(k); setSel([]); }} className={`glass rounded-xl p-2.5 text-center ${status === k ? '!border-gold-400 bg-gold-500/10' : ''}`}>
            <div className="text-xl font-bold gold-text">{n ?? 0}</div><div className="text-[11px] text-gray-400">{l}</div>
          </button>
        ))}
      </div>

      <div className="glass rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <input className="field !w-auto flex-1 min-w-[200px]" placeholder="🔎 الاسم أو الهاتف أو رقم الطلب" value={q} onChange={e => setQ(e.target.value)} />
        <span className="text-xs text-gray-400">تصدير {sel.length ? `${sel.length} طلب محدد` : status ? `«${STATUS[status][0]}»` : 'الكل'}:</span>
        <a className="btn-gold rounded-xl px-4 py-2 text-sm" href={exportUrl('yalidine', 'xlsx')}>Yalidine Excel</a>
        <a className="btn-ghost" href={exportUrl('yalidine', 'csv')}>CSV</a>
        <a className="btn-gold rounded-xl px-4 py-2 text-sm" href={exportUrl('zr', 'xlsx')}>ZR Excel</a>
        <a className="btn-ghost" href={exportUrl('zr', 'csv')}>CSV</a>
        <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={'/admin/print?' + (sel.length ? 'ids=' + sel.join(',') : status ? 'status=' + status : 'status=confirmed')}>🖨️ طباعة بوليصات</a>
      </div>
      {err && <p className="text-red-400 text-sm" role="alert">{err}</p>}

      <div className="space-y-3">
        <label className="text-xs text-gray-400 flex items-center gap-2"><input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? [] : data.orders.map(o => o.id))} className="accent-yellow-500" /> تحديد الكل</label>
        {data.orders.map(o => {
          const risky = o._hist.bad >= 1 || o._blocked;
          return (
            <div key={o.id} className={`glass rounded-2xl p-4 ${risky ? '!border-red-500/40' : ''}`}>
              <div className="flex flex-wrap items-start gap-3">
                <input type="checkbox" checked={sel.includes(o.id)} onChange={() => toggle(o.id)} className="accent-yellow-500 mt-1.5" />
                <div className="min-w-[130px]">
                  <div className="font-bold text-gold-300" dir="ltr">{o.ref}</div>
                  <div className="text-[11px] text-gray-500">{new Date(o.created_at).toLocaleString('ar-DZ')}</div>
                  {o.source && <div className="text-[11px] text-blue-300">📣 {o.source}</div>}
                </div>
                <div className="flex-1 min-w-[170px]">
                  <div className="font-bold">{o.customer_name}</div>
                  <div className="flex gap-3 text-xs mt-1" dir="ltr">
                    <a className="text-gold-300 underline" href={`tel:${o.phone}`}>{o.phone}</a>
                    <a className="text-green-400 underline" target="_blank" rel="noopener noreferrer" href={waOf(o.phone)}>WhatsApp</a>
                  </div>
                  {o._blocked && <div className="text-[11px] text-red-300 mt-1">⛔ رقم محظور</div>}
                  {!o._blocked && o._hist.bad > 0 && <div className="text-[11px] text-orange-300 mt-1">⚠️ {o._hist.bad} طلب ملغى/مرتجع من {o._hist.n}</div>}
                  {o._hist.n > 1 && o._hist.bad === 0 && <div className="text-[11px] text-emerald-300 mt-1">⭐ زبون عائد ({o._hist.n} طلبات)</div>}
                </div>
                <div className="flex-1 min-w-[170px] text-sm">
                  <div>{String(o.wilaya_code).padStart(2, '0')} - {o.wilaya_name}</div>
                  <div className="text-xs text-gray-400">{o.commune} • {o.delivery_type === 'desk' ? '🏢 مكتب' : '🏠 منزل'}</div>
                  {o.address && <div className="text-xs text-gray-500">{o.address}</div>}
                </div>
                <div className="flex-1 min-w-[150px] text-sm">
                  <div>{o.product_name} <span className="text-gray-500">× {o.qty}</span></div>
                  <div className="text-xs text-gray-400">{o.bundle_label}{o.variant ? ` • ${o.variant}` : ''}</div>
                  {o.coupon_code && <div className="text-[11px] text-green-400">🏷 {o.coupon_code} (-{fmt(o.discount)})</div>}
                </div>
                <div className="text-end min-w-[110px]">
                  <div className="font-bold">{fmt(o.total)}</div>
                  <div className="text-[11px] text-gray-500">توصيل {o.shipping ? fmt(o.shipping) : 'مجاني'}</div>
                </div>
                <select value={o.status} onChange={e => update(o.id, { status: e.target.value })} className={`rounded-lg px-2 py-1.5 text-xs font-bold outline-none ${STATUS[o.status][1]}`}>
                  {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k} className="bg-ink-700 text-white">{v[0]}</option>)}
                </select>
                <button className="btn-ghost !py-1 !px-3" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? '▲' : '▼'}</button>
              </div>
              {open === o.id && (
                <div className="mt-4 pt-4 border-t border-gold-500/15 grid md:grid-cols-3 gap-3">
                  <label className="block text-xs text-gray-400">ملاحظة داخلية (تظهر في ملف التصدير)
                    <input className="field mt-1" defaultValue={o.note} maxLength={500} onBlur={e => e.target.value !== o.note && update(o.id, { note: e.target.value })} /></label>
                  <label className="block text-xs text-gray-400">رقم التتبع (Tracking)
                    <input dir="ltr" className="field mt-1" defaultValue={o.tracking} maxLength={60} onBlur={e => e.target.value !== o.tracking && update(o.id, { tracking: e.target.value })} /></label>
                  <div className="flex items-end">{!o._blocked && <button className="btn-ghost !border-red-500/40 !text-red-300" onClick={() => block(o)}>⛔ حظر هذا الرقم</button>}</div>
                </div>
              )}
            </div>
          );
        })}
        {!data.orders.length && <p className="p-10 text-center text-gray-500">{loading ? 'جارٍ التحميل...' : 'لا توجد طلبيات'}</p>}
      </div>
      <p className="text-xs text-gray-500">💡 حدّد طلبات بعينها لتصديرها فقط، أو اختر حالة ثم صدّر. راجع أعمدة الملف مع قالب شركة التوصيل قبل الرفع الأول.</p>
    </div>
  );
}
