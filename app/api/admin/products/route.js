import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const deny = () => NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });
const bad = m => NextResponse.json({ error: m }, { status: 400 });
const int = v => Math.max(0, Math.round(Number(v) || 0));
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const urlOk = u => /^https?:\/\//i.test(u) || u.startsWith('/');

function clean(b) {
  const slug = str(b.slug, 60).toLowerCase();
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) throw new Error('الرابط (slug) بالإنجليزية الصغيرة والأرقام والشرطة فقط');
  const name = str(b.name, 120);
  if (!name) throw new Error('اسم المنتج مطلوب');
  const bundles = (Array.isArray(b.bundles) ? b.bundles : [])
    .map(x => ({ qty: int(x.qty), total: int(x.total), freeShip: !!x.freeShip, label: str(x.label, 40), tag: str(x.tag, 40) }))
    .filter(x => x.qty >= 1 && x.label);
  if (!bundles.length) throw new Error('أضف عرضاً واحداً على الأقل (الكمية + الاسم + السعر)');
  const images = (Array.isArray(b.images) ? b.images : []).map(s => str(s, 600)).filter(Boolean);
  if (images.some(u => !urlOk(u))) throw new Error('روابط الصور يجب أن تبدأ بـ https://');
  const reviews = (Array.isArray(b.reviews) ? b.reviews : [])
    .map(r => ({ name: str(r.name, 60), city: str(r.city, 40), text: str(r.text, 400), stars: Math.min(5, Math.max(1, int(r.stars) || 5)) }))
    .filter(r => r.name && r.text);
  const options = (Array.isArray(b.options) ? b.options : [])
    .map(o => ({ name: str(o.name, 30), values: [...new Set((Array.isArray(o.values) ? o.values : []).map(v => str(v, 30)).filter(Boolean))].slice(0, 30) }))
    .filter(o => o.name && o.values.length);
  const stock = b.stock === '' || b.stock === null || b.stock === undefined ? null : int(b.stock);
  return {
    category: str(b.category, 40), cost_price: int(b.cost_price), stock, options, sort_order: Number.isFinite(+b.sort_order) ? Math.round(+b.sort_order) : 0,
    slug, name, description: str(b.description, 4000),
    unit_price: int(b.unit_price), old_price: b.old_price ? int(b.old_price) : null,
    features: (Array.isArray(b.features) ? b.features : []).map(s => str(s, 80)).filter(Boolean),
    images, bundles, reviews, is_active: b.is_active !== false
  };
}

export async function GET(req) {
  if (!(await isAdminRequest(req))) return deny();
  const { data, error } = await db().from('products').select('*').order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ products: data });
}

// إنشاء (بدون id) أو تعديل (مع id)
export async function POST(req) {
  if (!(await isAdminRequest(req))) return deny();
  const body = await req.json().catch(() => ({}));
  let row;
  try { row = clean(body); } catch (e) { return bad(e.message); }
  const q = body.id ? db().from('products').update(row).eq('id', body.id) : db().from('products').insert(row);
  const { data, error } = await q.select().single();
  if (error) return bad(error.code === '23505' ? 'هذا الرابط (slug) مستخدم لمنتج آخر' : error.message);
  return NextResponse.json({ product: data });
}

export async function DELETE(req) {
  if (!(await isAdminRequest(req))) return deny();
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return bad('معرّف مفقود');
  const { error } = await db().from('products').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
