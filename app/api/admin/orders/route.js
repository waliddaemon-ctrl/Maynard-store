import { db } from '@/lib/supabase';
import { admin, json, HttpError, str } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUSES = ['new', 'confirmed', 'shipping', 'delivered', 'returned', 'cancelled'];
const OUT = ['cancelled', 'returned']; // حالات تُرجع القطع إلى المخزون

export const GET = admin(async req => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get('status');
  const q = (sp.get('q') || '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().slice(0, 40);

  let query = db().from('orders').select('*').order('created_at', { ascending: false }).limit(500);
  if (STATUSES.includes(status)) query = query.eq('status', status);
  if (q) query = query.or(`phone.ilike.%${q}%,customer_name.ilike.%${q}%,ref.ilike.%${q}%`);
  const { data: orders, error } = await query;
  if (error) throw new Error(error.message);

  // سجلّ كل زبون: عدد طلباته السابقة والملغاة/المرتجعة + هل هو محظور
  const phones = [...new Set((orders || []).map(o => o.phone))];
  const hist = {}, blocked = new Set();
  if (phones.length) {
    const [{ data: h }, { data: bl }] = await Promise.all([
      db().from('orders').select('phone,status').in('phone', phones).limit(20000),
      db().from('blocked_phones').select('phone').in('phone', phones)
    ]);
    (h || []).forEach(r => {
      const x = (hist[r.phone] ||= { n: 0, bad: 0 });
      x.n++; if (OUT.includes(r.status)) x.bad++;
    });
    (bl || []).forEach(r => blocked.add(r.phone));
  }
  const rows = (orders || []).map(o => ({ ...o, _hist: hist[o.phone] || { n: 1, bad: 0 }, _blocked: blocked.has(o.phone) }));

  const { data: all } = await db().from('orders').select('status').limit(50000);
  const counts = { all: all?.length || 0 };
  STATUSES.forEach(s => (counts[s] = 0));
  (all || []).forEach(o => (counts[o.status] = (counts[o.status] || 0) + 1));
  return json({ orders: rows, counts });
});

// تعديل الحالة و/أو الملاحظة و/أو رقم التتبع — مع ضبط المخزون تلقائياً
export const PATCH = admin(async req => {
  const b = await req.json().catch(() => ({}));
  if (!b.id) throw new HttpError('معرّف مفقود');
  const supa = db();
  const patch = {};
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) throw new HttpError('حالة غير صالحة');
    patch.status = b.status;
  }
  if (b.note !== undefined) patch.note = str(b.note, 500);
  if (b.tracking !== undefined) patch.tracking = str(b.tracking, 60);
  if (!Object.keys(patch).length) throw new HttpError('لا شيء لتعديله');

  let prev = null;
  if (patch.status) {
    const { data } = await supa.from('orders').select('status,product_id,qty').eq('id', b.id).maybeSingle();
    if (!data) throw new HttpError('الطلب غير موجود', 404);
    prev = data;
  }
  const { error } = await supa.from('orders').update(patch).eq('id', b.id);
  if (error) throw new Error(error.message);

  // إلغاء/إرجاع ← تعود القطع للمخزون؛ إعادة فتح الطلب ← تُخصم من جديد
  if (prev && prev.product_id && patch.status !== prev.status) {
    const wasOut = OUT.includes(prev.status), isOut = OUT.includes(patch.status);
    if (!wasOut && isOut) await supa.rpc('increment_stock', { pid: prev.product_id, n: prev.qty });
    if (wasOut && !isOut) await supa.rpc('decrement_stock', { pid: prev.product_id, n: prev.qty });
  }
  return json({ ok: true });
});
