import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { db } from '@/lib/supabase';
import { getSettings } from '@/lib/data';
import { findWilaya } from '@/lib/wilayas';
import { priceOrder } from '@/lib/pricing';
import { checkCoupon } from '@/lib/coupon';
import { notifyTelegram } from '@/lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PHONE_RE = /^0[567]\d{8}$/;
const DAY = 24 * 3600 * 1000;
const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return fail('طلب غير صالح'); }

  // فخ البوتات: حقل مخفي — نتظاهر بالنجاح دون حفظ شيء
  if (b.hp) return NextResponse.json({ ok: true, ref: 'ORD-OK', total: 0, qty: 1 });

  const name = clip(b.name, 80);
  const phone = String(b.phone ?? '').replace(/\D/g, '');
  const commune = clip(b.commune, 60);
  const address = clip(b.address, 200);
  const dtype = b.deliveryType === 'desk' ? 'desk' : 'home';
  const wilaya = findWilaya(b.wilayaCode);
  const source = clip(b.source, 40);

  if (name.split(' ').length < 2 || name.length < 5 || /\d/.test(name)) return fail('يرجى إدخال الاسم الكامل');
  if (!PHONE_RE.test(phone)) return fail('رقم الهاتف غير صحيح (10 أرقام تبدأ بـ 05 أو 06 أو 07)');
  if (!wilaya) return fail('يرجى اختيار الولاية');
  if (commune.length < 2) return fail('يرجى إدخال البلدية');
  if (dtype === 'home' && address.length < 5) return fail('يرجى كتابة عنوان التوصيل');

  const supa = db();
  const settings = await getSettings();
  if (settings.store_open === false) return fail('المتجر في عطلة مؤقتة، عد إلينا قريباً 🌙', 503);

  // القائمة السوداء
  const { data: blocked } = await supa.from('blocked_phones').select('phone').eq('phone', phone).maybeSingle();
  if (blocked) return fail('تعذّر تنفيذ الطلب. تواصل معنا عبر واتساب.', 403);

  // المنتج والعرض والأسعار تُقرأ من القاعدة — لا نثق بأي سعر قادم من المتصفح
  const { data: product } = await supa.from('products').select('*').eq('id', String(b.productId)).eq('is_active', true).maybeSingle();
  if (!product) return fail('هذا المنتج غير متوفر حالياً', 404);
  const bundle = (product.bundles || [])[Number(b.bundleIndex)];
  if (!bundle) return fail('العرض المختار غير صالح');
  if (product.stock !== null && product.stock < bundle.qty) {
    return fail(product.stock === 0 ? 'نفدت الكمية، سنوفّره قريباً' : `المتوفر حالياً ${product.stock} قطعة فقط`, 409);
  }

  // الخيارات (المقاس/اللون...) — يجب أن تطابق ما حدّده المنتج
  const chosen = b.variant && typeof b.variant === 'object' ? b.variant : {};
  const parts = [];
  for (const opt of product.options || []) {
    const v = String(chosen[opt.name] ?? '');
    if (!opt.values.includes(v)) return fail(`يرجى اختيار ${opt.name}`);
    parts.push(`${opt.name}: ${v}`);
  }
  const variant = parts.join(' • ');

  // كود الخصم
  const cp = await checkCoupon(supa, b.coupon, bundle.total);
  if (!cp.ok) return fail(cp.error);

  const price = priceOrder({
    bundle, wilayaCode: wilaya[0], dtype, zones: settings.shipping_zones,
    freeShipMin: settings.free_shipping_min, discount: cp.discount
  });

  // منع الطلب المكرر: نفس الهاتف ونفس المنتج خلال 24 ساعة (ما لم يُلغَ الطلب السابق)
  const { data: dup } = await supa.from('orders').select('ref').eq('phone', phone).eq('product_id', product.id)
    .gte('created_at', new Date(Date.now() - DAY).toISOString()).neq('status', 'cancelled').limit(1);
  if (dup?.length) return fail('لقد أرسلت طلباً بهذا الرقم مؤخراً وهو قيد المعالجة. سنتصل بك قريباً.', 409);

  // تحديد المعدل: 5 طلبات/ساعة كحد أقصى لكل عنوان IP
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  const ip_hash = createHash('sha256').update(ip + (process.env.ADMIN_SECRET || '')).digest('hex').slice(0, 32);
  const { count } = await supa.from('orders').select('id', { count: 'exact', head: true })
    .eq('ip_hash', ip_hash).gte('created_at', new Date(Date.now() - 3600 * 1000).toISOString());
  if ((count || 0) >= 5) return fail('محاولات كثيرة، يرجى المحاولة لاحقاً', 429);

  const ref = 'MS-' + randomBytes(3).toString('hex').toUpperCase();
  const { error } = await supa.from('orders').insert({
    ref, product_id: product.id, product_name: product.name, bundle_label: bundle.label, qty: bundle.qty, variant,
    customer_name: name, phone, wilaya_code: wilaya[0], wilaya_name: wilaya[1], commune, address,
    delivery_type: dtype, cost: (product.cost_price || 0) * bundle.qty, subtotal: price.subtotal, discount: price.discount, coupon_code: cp.code,
    shipping: price.shipping, total: price.total, ip_hash, source
  });
  if (error) {
    console.error('insert order', error.message);
    return fail('تعذّر حفظ الطلب، حاول مجدداً', 500);
  }

  // أعمال لاحقة لا تُفشل الطلب إن تعثّرت
  await Promise.allSettled([
    product.stock !== null ? supa.rpc('decrement_stock', { pid: product.id, n: bundle.qty }) : null,
    cp.code ? supa.rpc('use_coupon', { c: cp.code }) : null,
    supa.from('leads').delete().eq('phone', phone),
    notifyTelegram(`🛒 طلب جديد ${ref}\n👤 ${name}\n📞 ${phone}\n📍 ${wilaya[1]} - ${commune} (${dtype === 'desk' ? 'مكتب' : 'منزل'})\n📦 ${product.name} — ${bundle.label}${variant ? '\n🎛 ' + variant : ''}\n💰 ${price.total} دج${cp.code ? `\n🏷 ${cp.code}` : ''}${source ? `\n📣 ${source}` : ''}`)
  ].filter(Boolean));

  return NextResponse.json({ ok: true, ref, total: price.total, qty: bundle.qty });
}
