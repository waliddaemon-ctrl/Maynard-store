import { db } from '@/lib/supabase';
import { admin, json, HttpError, int, str } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = admin(async () => {
  const { data, error } = await db().from('expenses').select('*').order('spent_on', { ascending: false }).order('created_at', { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return json({ expenses: data });
});

export const POST = admin(async req => {
  const b = await req.json().catch(() => ({}));
  const label = str(b.label, 80);
  if (!label) throw new HttpError('اكتب بيان المصروف');
  const spent_on = /^\d{4}-\d{2}-\d{2}$/.test(b.spent_on || '') ? b.spent_on : undefined;
  const { error } = await db().from('expenses').insert({ label, amount: int(b.amount), ...(spent_on && { spent_on }) });
  if (error) throw new Error(error.message);
  return json({ ok: true });
});

export const DELETE = admin(async req => {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) throw new HttpError('معرّف مفقود');
  const { error } = await db().from('expenses').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});
