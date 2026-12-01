import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { db } from '@/lib/supabase';
import { findWilaya } from '@/lib/wilayas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// يحفظ زبوناً أدخل رقمه ولم يُكمل الطلب (لتتصل به لاحقاً). لا يُنشئ طلباً.
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const phone = String(b.phone ?? '').replace(/\D/g, '');
  if (!/^0[567]\d{8}$/.test(phone)) return NextResponse.json({ ok: false }, { status: 400 });

  const supa = db();
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const ip_hash = createHash('sha256').update(ip + (process.env.ADMIN_SECRET || '')).digest('hex').slice(0, 32);
  const { count } = await supa.from('leads').select('id', { count: 'exact', head: true })
    .eq('ip_hash', ip_hash).gte('updated_at', new Date(Date.now() - 3600e3).toISOString());
  if ((count || 0) >= 10) return NextResponse.json({ ok: false }, { status: 429 });

  const { data: blocked } = await supa.from('blocked_phones').select('phone').eq('phone', phone).maybeSingle();
  if (blocked) return NextResponse.json({ ok: true });

  const { data: p } = await supa.from('products').select('id,name').eq('id', String(b.productId)).maybeSingle();
  const w = findWilaya(b.wilayaCode);
  await supa.from('leads').upsert({
    phone, name: String(b.name ?? '').trim().slice(0, 80), wilaya_name: w ? w[1] : '',
    product_id: p?.id ?? null, product_name: p?.name ?? '', source: String(b.source ?? '').slice(0, 40),
    ip_hash, contacted: false, updated_at: new Date().toISOString()
  }, { onConflict: 'phone' });
  return NextResponse.json({ ok: true });
}
