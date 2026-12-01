'use client';
import { useEffect, useState } from 'react';
import { api, L } from './shared';

const ZONE_HINT = { A: 'الشمال القريب (الجزائر، البليدة، تيزي وزو…)', B: 'الشمال والهضاب', C: 'الجنوب القريب', D: 'الجنوب', E: 'أقصى الجنوب' };

export default function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/api/admin/settings').then(j => setS(j.settings)).catch(e => setMsg({ err: e.message })); }, []);
  if (!s) return <p className="text-gray-400">{msg?.err || 'جارٍ التحميل...'}</p>;
  const set = (k, v) => setS(x => ({ ...x, [k]: v }));
  const setZ = (z, i, v) => setS(x => ({ ...x, shipping_zones: { ...x.shipping_zones, [z]: x.shipping_zones[z].map((n, j) => (j === i ? v : n)) } }));

  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(s) }); setMsg({ ok: 'تم الحفظ ✔' }); }
    catch (e2) { setMsg({ err: e2.message }); }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="space-y-6 max-w-3xl">
      <section className="glass rounded-3xl p-6 space-y-4">
        <h2 className="text-xl gold-text">🏪 حالة المتجر</h2>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="accent-yellow-500 w-5 h-5" checked={s.store_open !== false} onChange={e => set('store_open', e.target.checked)} />
          المتجر مفتوح لاستقبال الطلبات <span className="text-gray-500 text-xs">(أوقفه أثناء العطلة أو نفاد المخزون)</span></label>
        <L t="شريط إعلان أعلى الموقع (اختياري)"><input className="field" value={s.announcement} onChange={e => set('announcement', e.target.value)} placeholder="🎁 توصيل مجاني لكل طلب فوق 10,000 دج" /></L>
        <L t="توصيل مجاني عند بلوغ الطلب مبلغاً (دج) — 0 = معطّل"><input type="number" min="0" className="field" value={s.free_shipping_min} onChange={e => set('free_shipping_min', e.target.value)} /></L>
      </section>

      <section className="glass rounded-3xl p-6 space-y-4">
        <h2 className="text-xl gold-text">📊 أكواد التتبع (Pixels)</h2>
        <p className="text-xs text-gray-400 leading-6">ضع <b>المعرّف (ID) فقط</b> وليس الكود كاملاً — المتجر يضيف الكود الرسمي ويرسل أحداث ViewContent وInitiateCheckout وPurchase (بقيمة الطلب بالدينار DZD). اترك الحقل فارغاً للتعطيل.</p>
        <L t="Meta Pixel ID (Facebook/Instagram) — أرقام فقط"><input dir="ltr" inputMode="numeric" className="field" placeholder="123456789012345" value={s.meta_pixel_id} onChange={e => set('meta_pixel_id', e.target.value.trim())} /></L>
        <L t="TikTok Pixel ID"><input dir="ltr" className="field" placeholder="CXXXXXXXXXXXXXXXXXXX" value={s.tiktok_pixel_id} onChange={e => set('tiktok_pixel_id', e.target.value.trim())} /></L>
      </section>

      <section className="glass rounded-3xl p-6 space-y-4">
        <h2 className="text-xl gold-text">🏷️ الهوية والتواصل</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <L t="اسم العلامة"><input dir="ltr" className="field" value={s.brand} onChange={e => set('brand', e.target.value)} /></L>
          <L t="توقيعك في التذييل"><input className="field" value={s.signature} onChange={e => set('signature', e.target.value)} /></L>
          <L t="الشعار النصي (Tagline)"><input className="field" value={s.tagline} onChange={e => set('tagline', e.target.value)} /></L>
          <L t="رقم واتساب (213XXXXXXXXX)"><input dir="ltr" className="field" value={s.whatsapp} onChange={e => set('whatsapp', e.target.value)} /></L>
          <L t="رابط إنستغرام"><input dir="ltr" className="field" placeholder="https://instagram.com/..." value={s.instagram} onChange={e => set('instagram', e.target.value)} /></L>
          <L t="رابط فيسبوك"><input dir="ltr" className="field" placeholder="https://facebook.com/..." value={s.facebook} onChange={e => set('facebook', e.target.value)} /></L>
          <L t="رابط تيك توك"><input dir="ltr" className="field" placeholder="https://tiktok.com/@..." value={s.tiktok_url} onChange={e => set('tiktok_url', e.target.value)} /></L>
          <L t="أيام الضمان"><input type="number" min="0" className="field" value={s.warranty_days} onChange={e => set('warranty_days', e.target.value)} /></L>
        </div>
        <L t="نص صفحة الضمان والإرجاع (اتركه فارغاً لنص افتراضي)"><textarea rows={5} className="field" value={s.policy} onChange={e => set('policy', e.target.value)} /></L>
      </section>

      <section className="glass rounded-3xl p-6 space-y-4">
        <h2 className="text-xl gold-text">🚚 أسعار التوصيل (دج)</h2>
        <p className="text-xs text-gray-400">كل ولاية مرتبطة بفئة (A–E). ضع أسعار شركة التوصيل الفعلية لديك. العمود الأول للمنزل، والثاني للمكتب (Stop Desk).</p>
        {['A', 'B', 'C', 'D', 'E'].map(z => (
          <div key={z} className="grid grid-cols-12 gap-3 items-center">
            <div className="col-span-12 md:col-span-5 text-sm"><b className="text-gold-300">فئة {z}</b> <span className="text-gray-500 text-xs">{ZONE_HINT[z]}</span></div>
            <input type="number" min="0" className="field col-span-6 md:col-span-3" aria-label={`منزل ${z}`} value={s.shipping_zones[z][0]} onChange={e => setZ(z, 0, e.target.value)} />
            <input type="number" min="0" className="field col-span-6 md:col-span-3" aria-label={`مكتب ${z}`} value={s.shipping_zones[z][1]} onChange={e => setZ(z, 1, e.target.value)} />
          </div>
        ))}
      </section>

      {msg?.err && <p className="text-red-400 text-sm" role="alert">{msg.err}</p>}
      {msg?.ok && <p className="text-green-400 text-sm">{msg.ok}</p>}
      <button disabled={busy} className="btn-gold rounded-xl px-10 py-3">{busy ? '...' : 'حفظ الإعدادات'}</button>
    </form>
  );
}
