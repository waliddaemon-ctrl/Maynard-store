import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { checkCoupon } from '@/lib/coupon';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// حد بسيط لمنع تخمين الأكواد (20 محاولة / 10 دقائق لكل IP — في ذاكرة النسخة الحالية)
const hits = new Map();

export async function POST(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const h = hits.get(ip);
  if (h && Date.now() - h.t < 600000 && h.n >= 20) return NextResponse.json({ error: 'محاولات كثيرة، حاول لاحقاً' }, { status: 429 });
  hits.set(ip, { n: h && Date.now() - h.t < 600000 ? h.n + 1 : 1, t: h && Date.now() - h.t < 600000 ? h.t : Date.now() });

  const b = await req.json().catch(() => ({}));
  const supa = db();
  const { data: p } = await supa.from('products').select('bundles').eq('id', String(b.productId)).eq('is_active', true).maybeSingle();
  const bundle = p?.bundles?.[Number(b.bundleIndex)];
  if (!bundle) return NextResponse.json({ error: 'عرض غير صالح' }, { status: 400 });
  const r = await checkCoupon(supa, b.code, bundle.total);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json({ ok: true, code: r.code, discount: r.discount, label: r.label });
}
