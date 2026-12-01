'use client';
import { useEffect, useState } from 'react';
import { api, fmt } from './shared';

const Card = ({ label, value, hint, warn }) => (
  <div className={`glass rounded-2xl p-4 ${warn ? '!border-red-500/50' : ''}`}>
    <div className="text-xs text-gray-400">{label}</div>
    <div className="text-2xl font-bold gold-text mt-1">{value}</div>
    {hint && <div className="text-[11px] text-gray-500 mt-1">{hint}</div>}
  </div>
);

export default function Stats({ goto }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/api/admin/stats').then(setD).catch(e => setErr(e.message)); }, []);
  if (err) return <p className="text-red-400">{err}</p>;
  if (!d) return <p className="text-gray-400">جارٍ التحميل...</p>;
  const max = Math.max(1, ...d.days.map(x => x.orders));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card label="طلبات اليوم" value={d.today.orders} hint={fmt(d.today.revenue)} />
        <Card label="طلبات جديدة تنتظر التأكيد" value={d.pending} warn={d.pending > 0} />
        <Card label="مبيعات آخر 30 يوماً" value={fmt(d.d30.revenue)} hint={`${d.d30.orders} طلب`} />
        <Card label="نسبة الإلغاء/الإرجاع" value={d.d30.cancelRate + '%'} warn={d.d30.cancelRate > 30} hint="آخر 30 يوماً" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card label="ربح المنتجات (30 يوماً)" value={fmt(d.d30.gross)} hint="المبيعات − التكلفة − الخصومات" />
        <Card label="المصاريف (30 يوماً)" value={fmt(d.d30.expenses)} hint="من تبويب المصاريف" />
        <Card label="الربح الصافي" value={fmt(d.d30.profit)} warn={d.d30.profit < 0} hint="تقديري — يفترض أن الشحن يدفعه الزبون" />
        <Card label="متوسط قيمة الطلب" value={fmt(d.d30.orders ? Math.round(d.d30.revenue / Math.max(1, d.d30.orders - Math.round(d.d30.orders * d.d30.cancelRate / 100))) : 0)} />
      </div>

      {d.leads > 0 && (
        <button onClick={() => goto('leads')} className="w-full text-start glass rounded-2xl p-4 !border-gold-400/60">
          📞 لديك <b className="text-gold-300">{d.leads}</b> زبون أدخلوا أرقامهم ولم يُكملوا الطلب — اتصل بهم الآن لتحويلهم إلى مبيعات ←
        </button>
      )}
      {d.lowStock.length > 0 && (
        <div className="glass rounded-2xl p-4 !border-red-500/50 text-sm">
          ⚠️ مخزون منخفض: {d.lowStock.map(p => <span key={p.id} className="inline-block bg-red-500/15 text-red-200 rounded-full px-3 py-0.5 mx-1">{p.name} ({p.stock})</span>)}
        </div>
      )}

      <div className="glass rounded-2xl p-5">
        <h3 className="text-gold-300 mb-4">الطلبات في آخر 14 يوماً</h3>
        <div className="flex items-end gap-1.5 h-40" dir="ltr">
          {d.days.map(x => (
            <div key={x.day} className="flex-1 flex flex-col items-center justify-end h-full group" title={`${x.day}: ${x.orders} طلب — ${fmt(x.revenue)}`}>
              <span className="text-[10px] text-gray-400 mb-1">{x.orders || ''}</span>
              <div className="w-full rounded-t bg-gradient-to-t from-gold-600 to-gold-300" style={{ height: `${(x.orders / max) * 100}%`, minHeight: x.orders ? 4 : 2, opacity: x.orders ? 1 : 0.2 }} />
              <span className="text-[9px] text-gray-500 mt-1">{x.day.slice(8)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5">
          <h3 className="text-gold-300 mb-3">الأكثر مبيعاً</h3>
          {d.top.length ? d.top.map(t => <div key={t.name} className="flex justify-between text-sm py-1 border-b border-white/5"><span>{t.name}</span><b>{t.qty} قطعة</b></div>) : <p className="text-gray-500 text-sm">لا بيانات بعد</p>}
        </div>
        <div className="glass rounded-2xl p-5">
          <h3 className="text-gold-300 mb-3">مصادر الطلبات (الإعلانات)</h3>
          {d.sources.length ? d.sources.map(t => <div key={t.name} className="flex justify-between text-sm py-1 border-b border-white/5"><span>{t.name}</span><b>{t.n}</b></div>) : <p className="text-gray-500 text-sm">أضف <span dir="ltr">?utm_source=facebook</span> لروابط إعلاناتك لتظهر هنا.</p>}
        </div>
      </div>
    </div>
  );
}
