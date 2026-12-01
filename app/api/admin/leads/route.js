import { db } from '@/lib/supabase';
import { admin, json, HttpError } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = admin(async () => {
  const { data, error } = await db().from('leads').select('*').order('updated_at', { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return json({ leads: data });
});

export const PATCH = admin(async req => {
  const { id, contacted } = await req.json().catch(() => ({}));
  if (!id) throw new HttpError('معرّف مفقود');
  const { error } = await db().from('leads').update({ contacted: !!contacted }).eq('id', id);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});

export const DELETE = admin(async req => {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) throw new HttpError('معرّف مفقود');
  const { error } = await db().from('leads').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});
