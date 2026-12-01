'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { WILAYAS } from '@/lib/wilayas';
import { priceOrder } from '@/lib/pricing';
import { trackViewContent, trackInitiateCheckout, trackPurchase } from '@/lib/track';

const TRUST = ['🚚 توصيل لـ 58 ولاية', '💵 الدفع عند الاستلام', '🛡️ ضمان استبدال', '⚡ شحن سريع', '🔍 معاينة قبل الدفع', '📞 دعم عبر واتساب', '💎 جودة مضمونة'];
const PHONE_RE = /^0[567]\d{8}$/;
const fmt = n => new Intl.NumberFormat('ar-DZ').format(n) + ' دج';
const toLatin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function phoneStatus(v, final) {
  if (!v) return null;
  if (PHONE_RE.test(v)) return { ok: true, msg: '✔ رقم صحيح' };
  const prefixOk = v.length === 1 ? v === '0' : /^0[567]/.test(v);
  if (!prefixOk) return { msg: 'يجب أن يبدأ الرقم بـ 05 أو 06 أو 07' };
  if (v.length < 10 && !final) return null;
  return { msg: 'الرقم يجب أن يتكوّن من 10 أرقام' };
}
function nameOk(v) {
  const p = v.trim().replace(/\s+/g, ' ').split(' ');
  return p.length >= 2 && p.every(x => x.length >= 2) && !/\d/.test(v);
}

export default function ProductPage({ product, settings }) {
  const bundles = product.bundles || [];
  const images = product.images || [];
  const reviews = product.reviews || [];
  const options = product.options || [];
  const soldOut = product.stock === 0;
  const closed = settings.store_open === false;

  const [bi, setBi] = useState(0);
  const [img, setImg] = useState(0);
  const [f, setF] = useState({ name: '', phone: '', wilaya: '', commune: '', address: '', dtype: 'home' });
  const [variant, setVariant] = useState({});
  const [touched, setTouched] = useState({});
  const [alertMsg, setAlertMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [left, setLeft] = useState('--:--:--');
  const [cert, setCert] = useState({ no: '', date: '' });
  const [hp, setHp] = useState('');
  const [source, setSource] = useState('');
  const [code, setCode] = useState('');
  const [cp, setCp] = useState(null);
  const [cpMsg, setCpMsg] = useState('');
  const [showBar, setShowBar] = useState(true);
  const started = useRef(false);
  const leadSent = useRef('');

  const bundle = bundles[bi] || bundles[0];
  const set = (k, v) => {
    setF(s => ({ ...s, [k]: v }));
    if (!started.current) { started.current = true; trackInitiateCheckout(product); }
  };

  const price = useMemo(() => priceOrder({
    bundle, wilayaCode: f.wilaya, dtype: f.dtype, zones: settings.shipping_zones,
    freeShipMin: settings.free_shipping_min, discount: cp?.discount || 0
  }), [bundle, f.wilaya, f.dtype, settings, cp]);
  const shipFor = t => priceOrder({ bundle, wilayaCode: f.wilaya, dtype: t, zones: settings.shipping_zones, freeShipMin: settings.free_shipping_min, discount: cp?.discount || 0 }).shipping;
  const full = bundle.qty * product.unit_price;
  const save = Math.max(0, full - bundle.total) + price.discount;
  const wilayaName = WILAYAS.find(w => w[0] === +f.wilaya)?.[1];
  const ps = phoneStatus(f.phone, touched.phone);
  const toFree = settings.free_shipping_min > 0 && !bundle.freeShip ? settings.free_shipping_min - price.net : 0;

  /* ---------- تهيئة: تتبع، عدّاد، مصدر الزيارة، الشهادة، شريط الطلب ---------- */
  useEffect(() => {
    trackViewContent(product);
    const q = new URLSearchParams(location.search);
    setSource((q.get('utm_source') || (q.get('fbclid') ? 'facebook' : q.get('ttclid') ? 'tiktok' : '')).slice(0, 40));

    const key = 'offerEnd:' + product.id;
    let end = +ls.get(key);
    if (!end || end < Date.now()) { end = Date.now() + 6 * 3600e3; ls.set(key, String(end)); }
    const tick = () => {
      const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setLeft([s / 3600 | 0, (s % 3600) / 60 | 0, s % 60].map(x => String(x).padStart(2, '0')).join(':'));
    };
    tick();
    const t = setInterval(tick, 1000);
    const d = new Date();
    setCert({ no: `MS-${d.getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, date: d.toLocaleDateString('ar-DZ') });

    const el = document.getElementById('order');
    const io = el ? new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { threshold: 0.05 }) : null;
    io?.observe(el);
    return () => { clearInterval(t); io?.disconnect(); };
  }, [product]);

  /* ---------- حفظ الطلب المتروك: رقم صحيح ولم يؤكد بعد ---------- */
  useEffect(() => {
    if (!PHONE_RE.test(f.phone) || leadSent.current === f.phone) return;
    const t = setTimeout(() => {
      leadSent.current = f.phone;
      post('/api/leads', { phone: f.phone, name: f.name, wilayaCode: f.wilaya, productId: product.id, source }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [f.phone, f.name, f.wilaya, product.id, source]);

  /* ---------- كود الخصم ---------- */
  async function applyCoupon(c = code, idx = bi, silent = false) {
    if (!c.trim()) return;
    if (!silent) setCpMsg('...');
    try {
      const res = await post('/api/coupon', { code: c, productId: product.id, bundleIndex: idx });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setCp(null); return setCpMsg(j.error || 'كود غير صالح'); }
      setCp({ code: j.code, discount: j.discount, label: j.label });
      setCpMsg(`✔ تم تطبيق الخصم (${j.label})`);
    } catch { setCpMsg('تعذّر التحقق من الكود'); }
  }
  useEffect(() => { if (cp) applyCoupon(cp.code, bi, true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [bi]);

  const waLink = useMemo(() => {
    if (!settings.whatsapp) return null;
    const lines = ['السلام عليكم 👋', 'أريد الاستفسار/الطلب:', `📦 ${product.name}`, `🎁 العرض: ${bundle.label} (${fmt(bundle.total)})`];
    const v = options.map(o => variant[o.name] && `${o.name}: ${variant[o.name]}`).filter(Boolean);
    if (v.length) lines.push(`🎛 ${v.join(' • ')}`);
    if (wilayaName) lines.push(`📍 الولاية: ${wilayaName}`, `🚚 التوصيل: ${f.dtype === 'home' ? 'للمنزل' : 'للمكتب'} — ${price.shipping === 0 ? 'مجاني' : fmt(price.shipping)}`, `💰 الإجمالي: ${fmt(price.total)}`);
    return `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [settings.whatsapp, product.name, bundle, wilayaName, f.dtype, price, variant, options]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setAlertMsg('');
    setTouched({ name: true, phone: true, commune: true });
    if (closed) return setAlertMsg('المتجر في عطلة مؤقتة، عد إلينا قريباً 🌙');
    if (!nameOk(f.name)) return setAlertMsg('يرجى إدخال اسمك الكامل (الاسم واللقب).');
    if (!PHONE_RE.test(f.phone)) return setAlertMsg('رقم الهاتف غير صحيح: يجب أن يكون جزائرياً من 10 أرقام ويبدأ بـ 05 أو 06 أو 07.');
    for (const o of options) if (!variant[o.name]) return setAlertMsg(`يرجى اختيار ${o.name}.`);
    if (!f.wilaya) return setAlertMsg('يرجى اختيار الولاية.');
    if (f.commune.trim().length < 2) return setAlertMsg('يرجى إدخال البلدية.');
    if (f.dtype === 'home' && f.address.trim().length < 5) return setAlertMsg('يرجى كتابة عنوان التوصيل للمنزل.');
    if (ls.get('ord_' + f.phone) && Date.now() - +ls.get('ord_' + f.phone) < 24 * 3600e3) {
      return setAlertMsg('⚠️ لقد أرسلت طلباً بهذا الرقم مؤخراً وهو قيد المعالجة. سنتصل بك قريباً.');
    }
    setBusy(true);
    try {
      const res = await post('/api/orders', {
        productId: product.id, bundleIndex: bi, name: f.name, phone: f.phone, wilayaCode: +f.wilaya, commune: f.commune,
        address: f.address, deliveryType: f.dtype, variant, coupon: cp?.code || '', source, hp
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return setAlertMsg(j.error || 'تعذّر إرسال الطلب، حاول مرة أخرى.');
      ls.set('ord_' + f.phone, String(Date.now()));
      trackPurchase(product, j.qty || bundle.qty, j.total);
      setDone({ ref: j.ref, total: j.total, name: f.name });
      setF({ name: '', phone: '', wilaya: '', commune: '', address: '', dtype: 'home' });
      setTouched({}); setBi(0); setCp(null); setCode(''); setCpMsg(''); setVariant({}); started.current = false;
    } catch {
      setAlertMsg('تعذّر الاتصال بالخادم، تحقق من الإنترنت وحاول مجدداً.');
    } finally { setBusy(false); }
  }

  const avg = reviews.length ? reviews.reduce((a, r) => a + (r.stars || 5), 0) / reviews.length : 0;
  const renderImg = (i, big) => images[i]
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={images[i]} alt={product.name} className="w-full h-full object-cover" decoding="async" loading={i === 0 ? 'eager' : 'lazy'} />
    : <div className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#14141b,#2a2410 60%,#d4af37 170%)' }}><span className={big ? 'text-8xl' : 'text-3xl'}>💎</span></div>;

  return (
    <main className="pb-20 lg:pb-0">
      <div className="overflow-hidden border-b border-gold-500/20 bg-ink-800 py-2.5" aria-hidden="true">
        <div className="marquee text-sm text-gold-300">{[...TRUST, ...TRUST].map((t, i) => <span key={i} className="mx-8 whitespace-nowrap">{t}</span>)}</div>
      </div>

      {/* ===== المنتج ===== */}
      <section className="max-w-6xl mx-auto px-4 py-8 sm:py-10 grid lg:grid-cols-2 gap-8 lg:gap-10 items-start fade-in">
        <div>
          <div className="glass frame rounded-3xl p-2.5"><div className="aspect-[4/5] sm:aspect-square arch overflow-hidden relative">
            {renderImg(img, true)}
            {soldOut && <span className="absolute inset-0 bg-black/60 flex items-center justify-center text-xl font-bold">نفدت الكمية</span>}
          </div></div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5 mt-3">
              {images.map((_, i) => (
                <button key={i} type="button" onClick={() => setImg(i)} aria-label={`صورة ${i + 1}`}
                  className={`rounded-xl overflow-hidden aspect-square border ${i === img ? 'border-gold-400' : 'border-white/10 opacity-70'}`}>{renderImg(i)}</button>
              ))}
            </div>
          )}
        </div>
        <div>
          {product.category && <p className="text-gold-400 text-xs tracking-[.3em] mb-2">{product.category}</p>}
          <h1 className="text-3xl md:text-4xl leading-tight mb-3"><span className="gold-text">{product.name}</span></h1>
          {reviews.length > 0 && <div className="flex items-center gap-2 mb-3 text-gold-400"><span>{'★'.repeat(Math.round(avg))}</span><span className="text-gray-400 text-sm">({reviews.length} آراء)</span></div>}
          <div className="flex items-end gap-3 mb-4">
            <span className="text-4xl font-bold gold-text">{fmt(product.unit_price)}</span>
            {product.old_price ? <span className="text-gray-500 line-through">{fmt(product.old_price)}</span> : null}
          </div>
          {product.stock !== null && product.stock > 0 && product.stock <= 10 && <p className="text-red-300 text-sm mb-3">🔥 بقي {product.stock} قطعة فقط في المخزون</p>}
          <p className="text-gray-300 leading-8 mb-5 whitespace-pre-line">{product.description}</p>
          {product.features?.length > 0 && (
            <ul className="grid grid-cols-2 gap-2.5 mb-5 text-sm">
              {product.features.map((x, i) => <li key={i} className="glass rounded-xl px-3 py-2 flex items-center gap-2"><span className="text-gold-400">◆</span>{x}</li>)}
            </ul>
          )}
          <div className="glass rounded-xl p-3 text-center text-sm">⏳ العرض ينتهي خلال: <b className="text-gold-300 tabular-nums">{left}</b></div>
        </div>
      </section>

      {/* ===== الآراء ===== */}
      {reviews.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 py-8">
          <h2 className="text-2xl text-center gold-text">آراء عملائنا</h2>
          <div className="rule max-w-[10rem] mx-auto my-3 mb-6">◆</div>
          <div className="grid md:grid-cols-3 gap-4">
            {reviews.map((r, i) => (
              <article key={i} className="glass rounded-2xl p-5">
                <div className="text-gold-400 mb-2">{'★'.repeat(r.stars || 5)}</div>
                <p className="text-gray-300 text-sm leading-7 mb-4">“{r.text}”</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full btn-gold flex items-center justify-center">{r.name[0]}</div>
                  <div><div className="font-bold text-sm">{r.name}</div><div className="text-xs text-gray-500">{r.city}</div></div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ===== الطلب ===== */}
      <section id="order" className="max-w-6xl mx-auto px-4 py-10 scroll-mt-20">
        <div className="text-center mb-8">
          <h2 className="text-3xl gold-text">أكمل طلبك</h2>
          <div className="rule max-w-[10rem] mx-auto my-3">◆</div>
          <p className="text-gray-400 text-sm">الدفع عند الاستلام — لا تدفع إلا بعد معاينة طلبك</p>
        </div>
        {closed && <div className="max-w-2xl mx-auto mb-6 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-3 text-center text-sm text-yellow-200">🌙 المتجر في عطلة مؤقتة — لا يمكن إرسال طلبات الآن.</div>}

        <div className="grid lg:grid-cols-5 gap-6">
          <form onSubmit={submit} noValidate className="lg:col-span-3 glass frame rounded-3xl p-5 md:p-8 space-y-6">
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={e => setHp(e.target.value)} style={{ position: 'absolute', left: '-9999px', opacity: 0 }} name="website" />

            <div>
              <h3 className="mb-4 text-gold-300">1) اختر عرضك</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {bundles.map((b, i) => {
                  const dis = product.stock !== null && b.qty > product.stock;
                  return (
                    <button type="button" key={i} disabled={dis} onClick={() => setBi(i)}
                      className={`bundle glass rounded-2xl p-4 text-center relative disabled:opacity-40 ${i === bi ? 'active' : ''}`}>
                      {b.tag && <span className="absolute -top-3 left-1/2 -translate-x-1/2 btn-gold text-[11px] rounded-full px-3 py-0.5 whitespace-nowrap">{b.tag}</span>}
                      <div className="text-2xl mb-1">{'💎'.repeat(Math.min(b.qty, 3))}</div>
                      <div className="font-bold">{b.label}</div>
                      <div className="gold-text font-bold text-xl mt-1">{fmt(b.total)}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {options.length > 0 && (
              <div className="space-y-4">
                {options.map(o => (
                  <div key={o.name}>
                    <div className="text-sm text-gray-300 mb-2">{o.name} {variant[o.name] && <b className="text-gold-300">— {variant[o.name]}</b>}</div>
                    <div className="flex flex-wrap gap-2">
                      {o.values.map(v => <button key={v} type="button" onClick={() => setVariant(s => ({ ...s, [o.name]: v }))} className={`opt ${variant[o.name] === v ? 'on' : ''}`}>{v}</button>)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <h3 className="mb-3 text-gold-300">2) بيانات التوصيل</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-300 mb-1 block" htmlFor="fn">الاسم الكامل</label>
                  <input id="fn" className={`field ${touched.name && !nameOk(f.name) ? 'err' : ''}`} value={f.name} autoComplete="name"
                    onChange={e => set('name', e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))} placeholder="مثال: محمد بن علي" />
                  {touched.name && !nameOk(f.name) && <p className="text-xs text-red-400 mt-1">يرجى إدخال اسمك الكامل (الاسم واللقب)</p>}
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block" htmlFor="ph">رقم الهاتف</label>
                  <input id="ph" dir="ltr" inputMode="numeric" maxLength={10} autoComplete="tel" placeholder="05XXXXXXXX" style={{ textAlign: 'right' }}
                    className={`field ${ps ? (ps.ok ? 'ok' : 'err') : ''}`} value={f.phone}
                    onChange={e => set('phone', toLatin(e.target.value).replace(/\D/g, '').slice(0, 10))} onBlur={() => setTouched(t => ({ ...t, phone: true }))} />
                  {ps && <p className={`text-xs mt-1 ${ps.ok ? 'text-green-400' : 'text-red-400'}`}>{ps.msg}</p>}
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block" htmlFor="wl">الولاية</label>
                  <select id="wl" className="field" value={f.wilaya} onChange={e => set('wilaya', e.target.value)}>
                    <option value="">اختر الولاية...</option>
                    {WILAYAS.map(w => <option key={w[0]} value={w[0]}>{String(w[0]).padStart(2, '0')} - {w[1]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block" htmlFor="cm">البلدية</label>
                  <input id="cm" className="field" value={f.commune} onChange={e => set('commune', e.target.value)} placeholder="اسم البلدية" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {[['home', '🏠 للمنزل'], ['desk', '🏢 للمكتب']].map(([v, label]) => {
                  const p = f.wilaya ? shipFor(v) : null;
                  return (
                    <label key={v} className={`glass rounded-xl p-3 cursor-pointer flex items-center gap-2 text-sm ${f.dtype === v ? '!border-gold-400 bg-gold-500/10' : ''}`}>
                      <input type="radio" name="dtype" checked={f.dtype === v} onChange={() => set('dtype', v)} className="accent-yellow-500" />
                      {label}<span className="ms-auto text-gold-300">{p === null ? '—' : p === 0 ? 'مجاني' : fmt(p)}</span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-4">
                <label className="text-sm text-gray-300 mb-1 block" htmlFor="ad">العنوان {f.dtype === 'desk' && '(اختياري عند اختيار المكتب)'}</label>
                <textarea id="ad" rows={2} className="field" value={f.address} onChange={e => set('address', e.target.value)} placeholder="الحي، الشارع، رقم المنزل..." />
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 mb-1 block" htmlFor="cp">لديك كود خصم؟</label>
              <div className="flex gap-2">
                <input id="cp" dir="ltr" className="field uppercase" placeholder="CODE" value={code} maxLength={30}
                  onChange={e => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')); if (cp) { setCp(null); setCpMsg(''); } }} />
                <button type="button" onClick={() => applyCoupon()} disabled={!code} className="btn-ghost shrink-0">تطبيق</button>
              </div>
              {cpMsg && <p className={`text-xs mt-1 ${cp ? 'text-green-400' : 'text-red-400'}`}>{cpMsg}</p>}
            </div>

            {alertMsg && <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{alertMsg}</div>}
            <button disabled={busy || soldOut || closed} className="btn-gold w-full rounded-2xl py-4 text-lg">
              {soldOut ? 'نفدت الكمية' : busy ? 'جارٍ إرسال الطلب...' : `تأكيد الطلب — ${f.wilaya ? fmt(price.total) : fmt(bundle.total)}`}
            </button>
            <p className="text-center text-xs text-gray-500">🔒 بياناتك محمية ولا تُستخدم إلا لإتمام طلبك</p>
          </form>

          <aside className="lg:col-span-2">
            <div className="glass frame rounded-3xl p-6 lg:sticky lg:top-24">
              <h3 className="text-xl gold-text mb-4">ملخص الطلب</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-gray-400">العرض</dt><dd>{bundle.label}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-400">سعر المنتجات</dt><dd>{fmt(bundle.total)}</dd></div>
                {price.discount > 0 && <div className="flex justify-between text-green-400"><dt>كود الخصم {cp?.code}</dt><dd>-{fmt(price.discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-gray-400">التوصيل</dt><dd>{price.shipping === null ? 'اختر الولاية' : price.shipping === 0 ? 'مجاني 🎁' : fmt(price.shipping)}</dd></div>
                <hr className="border-gold-500/20" />
                <div className="flex justify-between text-lg font-bold"><dt>الإجمالي</dt><dd className="gold-text text-2xl">{price.shipping === null ? `${fmt(price.net)} + توصيل` : fmt(price.total)}</dd></div>
              </dl>
              {save > 0 && <p className="mt-3 text-xs text-green-400">🎉 وفّرت {fmt(save)} في هذا الطلب</p>}
              {toFree > 0 && <p className="mt-2 text-xs text-gold-300">أضف {fmt(toFree)} للحصول على توصيل مجاني 🚚</p>}
              {(bundle.freeShip || price.freeByThreshold) && <p className="mt-2 text-xs text-gold-300">🎉 حصلت على توصيل مجاني.</p>}
            </div>
          </aside>
        </div>
      </section>

      {/* ===== شهادة الضمان ===== */}
      <section className="max-w-4xl mx-auto px-4 py-10">
        <div className="glass frame rounded-3xl p-8 md:p-12 text-center relative overflow-hidden">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-128.webp" alt="" width="88" height="88" loading="lazy" className="mx-auto rounded-full logo-glow" />
            <p className="text-gold-400 tracking-[.3em] text-xs mt-4 mb-2 font-cinzel">DIGITAL WARRANTY CERTIFICATE</p>
            <h2 className="text-2xl gold-text mb-4">شهادة الضمان الرقمية</h2>
            <p className="text-gray-300 leading-8 max-w-2xl mx-auto">
              نحن في <b className="text-gold-300" dir="ltr">{settings.brand}</b> نضمن لك جودة المنتج وأصالته. إن لم يكن الطلب مطابقاً لما عُرض،
              فلك حق <b className="text-gold-300">{settings.warranty_days}</b> أيام للاستبدال أو الاسترجاع وفق شروطنا.
            </p>
            <div className="grid sm:grid-cols-3 gap-3 mt-8 text-sm">
              <div className="rounded-xl bg-white/5 p-4">✔ معاينة قبل الدفع</div>
              <div className="rounded-xl bg-white/5 p-4">✔ ضمان استبدال</div>
              <div className="rounded-xl bg-white/5 p-4">✔ دعم عبر واتساب</div>
            </div>
            <p className="mt-6 text-xs text-gray-500">رقم الشهادة: <span className="tabular-nums text-gold-300">{cert.no}</span> • {cert.date}</p>
          </div>
        </div>
      </section>

      {/* ===== شريط الطلب السريع للهاتف ===== */}
      {showBar && !soldOut && !closed && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bar-blur !border-b-0 border-t border-gold-500/25 px-4 py-2.5 flex items-center gap-3">
          <div className="leading-tight"><div className="text-[11px] text-gray-400">{bundle.label}</div><div className="gold-text font-bold">{fmt(bundle.total)}</div></div>
          <a href="#order" className="btn-gold rounded-xl py-2.5 flex-1 text-center">اطلب الآن</a>
        </div>
      )}

      {waLink && (
        <a href={waLink} target="_blank" rel="noopener noreferrer" aria-label="واتساب"
          className="float-wa fixed bottom-20 lg:bottom-6 left-4 z-50 w-12 h-12 rounded-full bg-[#25D366] flex items-center justify-center shadow-xl">
          <svg viewBox="0 0 32 32" className="w-7 h-7 fill-white"><path d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.7 1.9 6.6L3 29l7.1-2.2a12.6 12.6 0 0 0 5.9 1.5C23 28.3 28.6 22.7 28.6 15.8 28.6 8.7 23 3 16 3zm0 22.9c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.2 1.3 1.4-4.1-.3-.4a10.3 10.3 0 1 1 8.9 4.9zm5.6-7.7c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.4 8.4 0 0 1-4.1-3.6c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7c0 1.6 1.2 3.2 1.3 3.4s2.3 3.5 5.6 4.9c2 .9 2.8.9 3.8.8.6-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.2-.6-.4z" /></svg>
        </a>
      )}

      {done && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className="glass frame rounded-3xl p-8 max-w-md text-center bg-ink-800">
            <div className="text-5xl mb-3">✅</div>
            <h3 className="text-2xl gold-text mb-2">تم استلام طلبك!</h3>
            <p className="text-gray-300 text-sm leading-7">
              شكراً <b className="text-gold-300">{done.name}</b>!<br />رقم طلبك: <b className="text-gold-300" dir="ltr">{done.ref}</b><br />
              الإجمالي: <b>{fmt(done.total)}</b> — الدفع عند الاستلام.<br />سيتصل بك فريقنا لتأكيد الطلب.
            </p>
            {settings.whatsapp && <a className="btn-ghost inline-block mt-4" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(`مرحباً، أكّد طلبي رقم ${done.ref}`)}`}>تأكيد سريع عبر واتساب</a>}
            <div className="mt-3"><a className="text-xs text-gold-300 underline" href={`/track?ref=${done.ref}`}>تتبّع حالة طلبك</a></div>
            <div><button onClick={() => setDone(null)} className="btn-gold rounded-xl px-8 py-3 mt-5">حسناً</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
