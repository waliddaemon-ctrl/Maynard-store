'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, fmt, L } from './shared';

const emptyProduct = {
  slug: '', name: '', category: '', description: '', unit_price: 0, cost_price: 0, old_price: '', stock: '', sort_order: 0, is_active: true,
  features: '', images: [], reviews: '', options: [],
  bundles: [{ qty: 1, total: 0, label: 'قطعة واحدة', tag: '', freeShip: false }]
};
const toForm = p => ({
  ...p, old_price: p.old_price ?? '', stock: p.stock ?? '', features: (p.features || []).join('\n'), images: p.images || [],
  reviews: (p.reviews || []).map(r => `${r.name} | ${r.city} | ${r.text}`).join('\n'),
  options: (p.options || []).map(o => ({ name: o.name, values: o.values.join('، ') }))
});
const fromForm = f => ({
  ...f,
  features: f.features.split('\n').map(s => s.trim()).filter(Boolean),
  options: f.options.map(o => ({ name: o.name, values: o.values.split(/[,،\n]/).map(s => s.trim()).filter(Boolean) })),
  reviews: f.reviews.split('\n').map(l => l.split('|').map(s => s.trim())).filter(a => a[0] && a[2])
    .map(a => ({ name: a[0], city: a[1] || '', text: a.slice(2).join(' | '), stars: 5 }))
});

// ضغط الصورة في المتصفح قبل الرفع (أقصى 1200px، WebP) ← متجر أخف وأسرع
async function compress(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', 0.82));
  if (!blob) throw new Error('تعذّر معالجة الصورة');
  return blob;
}

export default function Products() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(false);
  const fileRef = useRef(null);
  const load = useCallback(async () => { try { setList((await api('/api/admin/products')).products); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setB = (i, k, v) => setForm(f => ({ ...f, bundles: f.bundles.map((b, j) => (j === i ? { ...b, [k]: v } : b)) }));
  const setO = (i, k, v) => setForm(f => ({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, [k]: v } : o)) }));

  async function upload(files) {
    setUp(true); setErr('');
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', await compress(file), 'p.webp');
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || 'فشل الرفع');
        setForm(f => ({ ...f, images: [...f.images, j.url] }));
      }
    } catch (e) { setErr(e.message); }
    setUp(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function save(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api('/api/admin/products', { method: 'POST', body: JSON.stringify(fromForm(form)) }); setForm(null); await load(); }
    catch (e2) { setErr(e2.message); }
    setBusy(false);
  }
  async function del(p) {
    if (!confirm(`حذف «${p.name}» نهائياً؟ (الطلبيات القديمة تبقى محفوظة)`)) return;
    try { await api('/api/admin/products?id=' + p.id, { method: 'DELETE' }); await load(); } catch (e) { setErr(e.message); }
  }

  if (form) {
    return (
      <form onSubmit={save} className="glass rounded-3xl p-6 space-y-5 max-w-3xl">
        <h2 className="text-2xl gold-text">{form.id ? 'تعديل المنتج' : 'منتج جديد'}</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <L t="اسم المنتج"><input className="field" required value={form.name} onChange={e => set('name', e.target.value)} /></L>
          <L t="الرابط (slug) بالإنجليزية — مثال: gold-watch"><input className="field" dir="ltr" required pattern="[a-z0-9\-]{2,60}" value={form.slug} onChange={e => set('slug', e.target.value.toLowerCase())} /></L>
          <L t="سعر القطعة (دج)"><input type="number" min="0" className="field" required value={form.unit_price} onChange={e => set('unit_price', e.target.value)} /></L>
          <L t="تكلفتك للقطعة (لحساب الربح — لا تظهر للزبون)"><input type="number" min="0" className="field" value={form.cost_price} onChange={e => set('cost_price', e.target.value)} /></L>
          <L t="السعر القديم المشطوب (اختياري)"><input type="number" min="0" className="field" value={form.old_price} onChange={e => set('old_price', e.target.value)} /></L>
          <L t="التصنيف (اختياري)"><input className="field" value={form.category} onChange={e => set('category', e.target.value)} placeholder="ساعات، عطور..." /></L>
          <L t="المخزون (فارغ = غير محدود)"><input type="number" min="0" className="field" value={form.stock} onChange={e => set('stock', e.target.value)} /></L>
          <L t="ترتيب الظهور (الأكبر أولاً)"><input type="number" className="field" value={form.sort_order} onChange={e => set('sort_order', e.target.value)} /></L>
        </div>
        <L t="الوصف"><textarea rows={4} className="field" value={form.description} onChange={e => set('description', e.target.value)} /></L>

        <div>
          <div className="text-sm text-gold-300 mb-2 font-bold">الصور (الأولى هي الغلاف)</div>
          <div className="flex flex-wrap gap-3">
            {form.images.map((u, i) => (
              <div key={u + i} className="relative w-24 h-24 rounded-xl overflow-hidden border border-gold-500/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="w-full h-full object-cover" />
                <button type="button" aria-label="حذف الصورة" onClick={() => set('images', form.images.filter((_, j) => j !== i))} className="absolute top-1 right-1 bg-black/70 rounded-full w-6 h-6 text-xs">✕</button>
                {i > 0 && <button type="button" aria-label="اجعلها الغلاف" onClick={() => set('images', [u, ...form.images.filter((_, j) => j !== i)])} className="absolute bottom-1 left-1 bg-black/70 rounded px-1 text-[10px]">★</button>}
              </div>
            ))}
            <button type="button" disabled={up} onClick={() => fileRef.current?.click()} className="w-24 h-24 rounded-xl border-2 border-dashed border-gold-500/40 text-gold-300 text-sm">{up ? '...' : '+ رفع'}</button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e => upload([...e.target.files])} />
          </div>
          <p className="text-[11px] text-gray-500 mt-2">تُضغط الصور تلقائياً إلى WebP قبل الرفع ليبقى المتجر خفيفاً.</p>
        </div>

        <L t="المميزات (كل ميزة في سطر)"><textarea rows={3} className="field" value={form.features} onChange={e => set('features', e.target.value)} /></L>

        <div>
          <div className="text-sm text-gold-300 mb-2 font-bold">الخيارات (المقاس، اللون...) — اختياري</div>
          {form.options.map((o, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 mb-2">
              <input className="field col-span-4" placeholder="الاسم: المقاس" value={o.name} onChange={e => setO(i, 'name', e.target.value)} />
              <input className="field col-span-7" placeholder="القيم مفصولة بفاصلة: S، M، L" value={o.values} onChange={e => setO(i, 'values', e.target.value)} />
              <button type="button" className="col-span-1 text-red-400" onClick={() => set('options', form.options.filter((_, j) => j !== i))} aria-label="حذف">✕</button>
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={() => set('options', [...form.options, { name: '', values: '' }])}>+ إضافة خيار</button>
        </div>

        <div>
          <div className="text-sm text-gold-300 mb-2 font-bold">العروض (Bundles)</div>
          <div className="space-y-2">
            {form.bundles.map((b, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <input type="number" min="1" className="field col-span-2" placeholder="الكمية" value={b.qty} onChange={e => setB(i, 'qty', e.target.value)} />
                <input className="field col-span-3" placeholder="الاسم (قطعتان)" value={b.label} onChange={e => setB(i, 'label', e.target.value)} />
                <input type="number" min="0" className="field col-span-2" placeholder="السعر الإجمالي" value={b.total} onChange={e => setB(i, 'total', e.target.value)} />
                <input className="field col-span-2" placeholder="شارة" value={b.tag} onChange={e => setB(i, 'tag', e.target.value)} />
                <label className="col-span-2 text-xs flex items-center gap-1"><input type="checkbox" className="accent-yellow-500" checked={!!b.freeShip} onChange={e => setB(i, 'freeShip', e.target.checked)} />توصيل مجاني</label>
                <button type="button" className="col-span-1 text-red-400" onClick={() => set('bundles', form.bundles.filter((_, j) => j !== i))} aria-label="حذف العرض">✕</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-ghost mt-2" onClick={() => set('bundles', [...form.bundles, { qty: 1, total: 0, label: '', tag: '', freeShip: false }])}>+ إضافة عرض</button>
        </div>

        <L t="آراء الزبائن الحقيقية (سطر لكل رأي: الاسم | المدينة | النص)">
          <textarea rows={3} className="field" value={form.reviews} onChange={e => set('reviews', e.target.value)} placeholder="محمد | وهران | منتج ممتاز وصلني في 3 أيام" />
        </L>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-yellow-500" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} /> المنتج ظاهر في المتجر</label>
        {err && <p className="text-red-400 text-sm" role="alert">{err}</p>}
        <div className="flex gap-3">
          <button disabled={busy || up} className="btn-gold rounded-xl px-8 py-3">{busy ? '...' : 'حفظ'}</button>
          <button type="button" className="btn-ghost" onClick={() => { setForm(null); setErr(''); }}>إلغاء</button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <button className="btn-gold rounded-xl px-5 py-2.5" onClick={() => setForm(emptyProduct)}>+ منتج جديد</button>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {list.map(p => (
          <div key={p.id} className="glass rounded-2xl p-4 flex gap-4 items-center">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-ink-700 shrink-0 flex items-center justify-center">
              {p.images?.[0] ? <img src={p.images[0]} alt="" className="w-full h-full object-cover" /> : <span className="text-3xl">💎</span>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate">{p.name} {!p.is_active && <span className="text-xs text-red-300">(مخفي)</span>}</div>
              <div className="text-sm text-gold-300">{fmt(p.unit_price)} {p.stock !== null && <span className={`text-xs ${p.stock <= 5 ? 'text-red-300' : 'text-gray-400'}`}>• مخزون {p.stock}</span>}</div>
              <a href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-gray-400 underline" dir="ltr">/p/{p.slug}</a>
            </div>
            <div className="flex flex-col gap-2">
              <button className="btn-ghost !py-1" onClick={() => setForm(toForm(p))}>تعديل</button>
              <button className="btn-ghost !py-1 !border-red-500/40 !text-red-300" onClick={() => del(p)}>حذف</button>
            </div>
          </div>
        ))}
        {!list.length && <p className="text-gray-500">لا توجد منتجات بعد.</p>}
      </div>
    </div>
  );
}
