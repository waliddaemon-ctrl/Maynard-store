import { db } from '@/lib/supabase';
import { admin, json } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAY = 86400000;
const dayKey = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' }); // YYYY-MM-DD

export const GET = admin(async () => {
  const supa = db();
  const since = new Date(Date.now() - 30 * DAY).toISOString();
  const [{ data: orders }, { data: exp }] = await Promise.all([
    supa.from('orders').select('created_at,total,subtotal,discount,cost,status,product_name,qty,source').gte('created_at', since).limit(10000),
    supa.from('expenses').select('amount').gte('spent_on', dayKey(Date.now() - 30 * DAY))
  ]);

  const real = o => o.status !== 'cancelled' && o.status !== 'returned';
  const today = dayKey(Date.now());
  const days = [];
  for (let i = 13; i >= 0; i--) days.push({ day: dayKey(Date.now() - i * DAY), orders: 0, revenue: 0 });
  const idx = Object.fromEntries(days.map((d, i) => [d.day, i]));
  const top = {}, src = {};
  let rev30 = 0, n30 = 0, cancelled = 0, todayN = 0, todayRev = 0, pending = 0, gross = 0;
  for (const o of orders || []) {
    const k = dayKey(o.created_at);
    n30++;
    if (!real(o)) cancelled++;
    if (o.status === 'new') pending++;
    if (real(o)) {
      rev30 += o.total;
      gross += o.subtotal - o.discount - o.cost;      // ربح المنتجات (الشحن يُحمَّل على الزبون)
      top[o.product_name] = (top[o.product_name] || 0) + o.qty;
      if (o.source) src[o.source] = (src[o.source] || 0) + 1;
    }
    if (k === today) { todayN++; if (real(o)) todayRev += o.total; }
    if (k in idx) { days[idx[k]].orders++; if (real(o)) days[idx[k]].revenue += o.total; }
  }
  const expenses = (exp || []).reduce((a, e) => a + e.amount, 0);

  const [{ count: leads }, { data: low }] = await Promise.all([
    supa.from('leads').select('id', { count: 'exact', head: true }).eq('contacted', false),
    supa.from('products').select('id,name,stock').eq('is_active', true).not('stock', 'is', null).lte('stock', 5).order('stock')
  ]);

  return json({
    today: { orders: todayN, revenue: todayRev }, pending, leads: leads || 0,
    d30: { orders: n30, revenue: rev30, cancelRate: n30 ? Math.round((cancelled / n30) * 100) : 0, gross, expenses, profit: gross - expenses },
    days, lowStock: low || [],
    top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, qty]) => ({ name, qty })),
    sources: Object.entries(src).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => ({ name, n }))
  });
});
