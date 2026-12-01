'use client';
import { useState } from 'react';

const STEPS = [['new', 'استلمنا طلبك'], ['confirmed', 'تم التأكيد'], ['shipping', 'في الطريق إليك'], ['delivered', 'تم التسليم']];
const fmt = n => new Intl.NumberFormat('ar-DZ').format(n) + ' دج';
const toLatin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

export default function TrackForm({ initialRef = '' }) {
  const [ref, setRef] = useState(initialRef);
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr(''); setOrder(null);
    try {
      const res = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref, phone }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setErr(j.error || 'تعذّر التتبع'); else setOrder(j.order);
    } catch { setErr('تعذّر الاتصال، حاول مجدداً'); }
    setBusy(false);
  }

  const idx = order ? STEPS.findIndex(s => s[0] === order.status) : -1;
  const bad = order && (order.status === 'cancelled' || order.status === 'returned');

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="glass frame rounded-3xl p-6 space-y-4">
        <label className="block text-sm text-gray-300">رقم الطلب
          <input dir="ltr" className="field mt-1" placeholder="MS-XXXXXX" value={ref} onChange={e => setRef(e.target.value.toUpperCase())} required /></label>
        <label className="block text-sm text-gray-300">رقم الهاتف المستعمل في الطلب
          <input dir="ltr" inputMode="numeric" maxLength={10} className="field mt-1" placeholder="05XXXXXXXX" style={{ textAlign: 'right' }}
            value={phone} onChange={e => setPhone(toLatin(e.target.value).replace(/\D/g, '').slice(0, 10))} required /></label>
        {err && <p role="alert" className="text-red-400 text-sm">{err}</p>}
        <button disabled={busy} className="btn-gold w-full rounded-2xl py-3">{busy ? '...' : 'تتبّع'}</button>
      </form>

      {order && (
        <div className="glass frame rounded-3xl p-6 space-y-5 fade-in">
          <div className="flex justify-between items-start gap-3">
            <div><div className="text-gold-300 font-bold" dir="ltr">{order.ref}</div><div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString('ar-DZ')}</div></div>
            <div className="text-end"><div className="font-bold">{fmt(order.total)}</div><div className="text-xs text-gray-400">الدفع عند الاستلام</div></div>
          </div>
          <div className="text-sm text-gray-300">
            {order.product_name} <span className="text-gray-500">× {order.qty}</span>
            <div className="text-xs text-gray-400">{order.bundle_label}{order.variant ? ` • ${order.variant}` : ''}</div>
            <div className="text-xs text-gray-400 mt-1">📍 {order.wilaya_name} — {order.commune} • {order.delivery_type === 'desk' ? 'مكتب' : 'منزل'}</div>
          </div>
          {bad ? (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
              {order.status === 'cancelled' ? 'تم إلغاء هذا الطلب.' : 'تم إرجاع هذا الطلب.'} للاستفسار تواصل معنا عبر واتساب.
            </div>
          ) : (
            <ol className="space-y-3">
              {STEPS.map(([k, label], i) => (
                <li key={k} className={`flex items-center gap-3 ${i <= idx ? 'text-gold-300' : 'text-gray-600'}`}>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i <= idx ? 'btn-gold' : 'border border-gray-700'}`}>{i <= idx ? '✓' : i + 1}</span>
                  <span className={i === idx ? 'font-bold' : ''}>{label}</span>
                </li>
              ))}
            </ol>
          )}
          {order.tracking && <div className="text-xs text-gray-400">رقم تتبع شركة التوصيل: <b className="text-gold-300" dir="ltr">{order.tracking}</b></div>}
        </div>
      )}
    </div>
  );
}
