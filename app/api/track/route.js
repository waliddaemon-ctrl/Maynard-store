import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// محدّد معدل بسيط (في ذاكرة النسخة) لمنع تخمين أرقام الطلبات
const hits = new Map();
const LIMIT = 12, WINDOW = 10 * 60 * 1000;

export async function POST(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const h = (hits.get(ip) || []).filter(t => Date.now() - t < WINDOW);
  if (h.length >= LIMIT) return NextResponse.json({ error: 'محاولات كثيرة، حاول بعد قليل' }, { status: 429 });
  hits.set(ip, [...h, Date.now()]);

  const b = await req.json().catch(() => ({}));
  const ref = String(b.ref ?? '').trim().toUpperCase().slice(0, 20);
  const phone = String(b.phone ?? '').replace(/\D/g, '');
  if (!/^[A-Z0-9-]{4,20}$/.test(ref) || !/^0[567]\d{8}$/.test(phone)) {
    return NextResponse.json({ error: 'تأكد من رقم الطلب ورقم الهاتف' }, { status: 400 });
  }
  // لا نكشف شيئاً إلا إذا تطابق رقم الطلب مع رقم الهاتف معاً
  const { data: o } = await db().from('orders')
    .select('ref,status,product_name,bundle_label,variant,qty,total,wilaya_name,commune,delivery_type,tracking,created_at')
    .eq('ref', ref).eq('phone', phone).maybeSingle();
  if (!o) return NextResponse.json({ error: 'لم نجد طلباً بهذه البيانات' }, { status: 404 });
  return NextResponse.json({ order: o });
}
