import { db } from '@/lib/supabase';
import { admin, json, HttpError, str } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = admin(async () => {
  const { data, error } = await db().from('blocked_phones').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return json({ blocked: data });
});

export const POST = admin(async req => {
  const b = await req.json().catch(() => ({}));
  const phone = String(b.phone ?? '').replace(/\D/g, '');
  if (!/^0[567]\d{8}$/.test(phone)) throw new HttpError('رقم هاتف غير صالح');
  const { error } = await db().from('blocked_phones').upsert({ phone, reason: str(b.reason, 120) });
  if (error) throw new Error(error.message);
  await db().from('leads').delete().eq('phone', phone);
  return json({ ok: true });
});

export const DELETE = admin(async req => {
  const phone = req.nextUrl.searchParams.get('phone');
  if (!phone) throw new HttpError('رقم مفقود');
  const { error } = await db().from('blocked_phones').delete().eq('phone', phone);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});
