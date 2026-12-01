import { db } from '@/lib/supabase';
import { admin, json, HttpError, int, str } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = admin(async () => {
  const { data, error } = await db().from('coupons').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return json({ coupons: data });
});

export const POST = admin(async req => {
  const b = await req.json().catch(() => ({}));
  const code = str(b.code, 30).toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new HttpError('الكود: 3–30 حرفاً إنجليزياً/أرقاماً (مثال: WELCOME10)');
  const kind = b.kind === 'fixed' ? 'fixed' : 'percent';
  const value = int(b.value);
  if (value < 1 || (kind === 'percent' && value > 90)) throw new HttpError(kind === 'percent' ? 'النسبة بين 1 و 90' : 'قيمة الخصم غير صالحة');
  const expires = b.expires_at ? new Date(b.expires_at) : null;
  if (expires && isNaN(expires)) throw new HttpError('تاريخ الانتهاء غير صالح');
  const row = {
    code, kind, value, min_total: int(b.min_total), max_uses: int(b.max_uses),
    expires_at: expires ? expires.toISOString() : null, is_active: b.is_active !== false
  };
  const q = b.id ? db().from('coupons').update(row).eq('id', b.id) : db().from('coupons').insert(row);
  const { error } = await q;
  if (error) throw new HttpError(error.code === '23505' ? 'هذا الكود موجود مسبقاً' : error.message);
  return json({ ok: true });
});

export const DELETE = admin(async req => {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) throw new HttpError('معرّف مفقود');
  const { error } = await db().from('coupons').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});
