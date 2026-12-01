import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifySession } from '@/lib/auth';
import { db } from '@/lib/supabase';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'طباعة بوليصات التوصيل' };
const STATUSES = ['new', 'confirmed', 'shipping', 'delivered', 'returned', 'cancelled'];
const fmt = n => new Intl.NumberFormat('ar-DZ').format(n || 0) + ' دج';

export default async function Print({ searchParams }) {
  if (!(await verifySession(cookies().get(COOKIE)?.value))) redirect('/admin/login');
  const ids = String(searchParams?.ids || '').split(',').filter(x => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 100);
  let q = db().from('orders').select('*').order('created_at', { ascending: true }).limit(100);
  if (ids.length) q = q.in('id', ids);
  else q = q.eq('status', STATUSES.includes(searchParams?.status) ? searchParams.status : 'confirmed');
  const { data: orders } = await q;

  return (
    <div className="bg-white text-black min-h-screen p-4">
      <style>{`@media print { .no-print{display:none!important} body{background:#fff!important} .slip{break-inside:avoid} } body{background:#fff}`}</style>
      <div className="no-print flex items-center justify-between mb-4">
        <b>{orders?.length || 0} بوليصة</b><PrintButton />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(orders || []).map(o => (
          <div key={o.id} className="slip border-2 border-black rounded-lg p-4 text-sm leading-7">
            <div className="flex justify-between items-center border-b border-black pb-2 mb-2">
              <b className="text-lg tracking-widest" dir="ltr">MAYNARD&apos;S STORE</b>
              <span dir="ltr" className="font-mono font-bold">{o.ref}</span>
            </div>
            <div><b>الزبون:</b> {o.customer_name}</div>
            <div><b>الهاتف:</b> <span dir="ltr" className="font-mono text-base">{o.phone}</span></div>
            <div><b>الولاية:</b> {String(o.wilaya_code).padStart(2, '0')} - {o.wilaya_name} &nbsp; <b>البلدية:</b> {o.commune}</div>
            <div><b>التوصيل:</b> {o.delivery_type === 'desk' ? 'مكتب (Stop Desk)' : 'منزل'}{o.address ? ` — ${o.address}` : ''}</div>
            <div><b>المنتج:</b> {o.product_name} × {o.qty}{o.variant ? ` (${o.variant})` : ''}</div>
            {o.note && <div><b>ملاحظة:</b> {o.note}</div>}
            <div className="mt-2 border-t border-black pt-2 text-center text-xl font-black">المبلغ عند الاستلام: {fmt(o.total)}</div>
          </div>
        ))}
      </div>
      {!orders?.length && <p className="text-center text-gray-500 py-10">لا توجد طلبيات لطباعتها</p>}
    </div>
  );
}
