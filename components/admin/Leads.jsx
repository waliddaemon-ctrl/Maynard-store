'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, waOf } from './shared';

export default function Leads() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const load = useCallback(async () => { try { setList((await api('/api/admin/leads')).leads); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);

  const mark = async (l, contacted) => { await api('/api/admin/leads', { method: 'PATCH', body: JSON.stringify({ id: l.id, contacted }) }).catch(e => setErr(e.message)); setList(x => x.map(i => (i.id === l.id ? { ...i, contacted } : i))); };
  const del = async l => { await api('/api/admin/leads?id=' + l.id, { method: 'DELETE' }).catch(e => setErr(e.message)); setList(x => x.filter(i => i.id !== l.id)); };
  const block = async l => { if (!confirm(`حظر ${l.phone}؟`)) return; await api('/api/admin/blocked', { method: 'POST', body: JSON.stringify({ phone: l.phone, reason: 'من الطلبات المتروكة' }) }).catch(e => setErr(e.message)); setList(x => x.filter(i => i.id !== l.id)); };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-400 leading-7">هؤلاء زبائن كتبوا رقم هاتف صحيحاً ثم غادروا قبل تأكيد الطلب. تواصل معهم عبر واتساب خلال ساعات — غالباً ما يتحوّلون إلى مبيعات. يختفي الزبون تلقائياً عند إتمامه طلباً.</p>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="grid gap-3">
        {list.map(l => (
          <div key={l.id} className={`glass rounded-2xl p-4 flex flex-wrap items-center gap-3 ${l.contacted ? 'opacity-50' : ''}`}>
            <div className="flex-1 min-w-[160px]">
              <div className="font-bold">{l.name || 'بدون اسم'}</div>
              <div className="text-xs text-gray-400" dir="ltr">{l.phone}</div>
            </div>
            <div className="flex-1 min-w-[160px] text-sm text-gray-300">{l.product_name || '—'}<div className="text-xs text-gray-500">{l.wilaya_name} {l.source && `• 📣 ${l.source}`}</div></div>
            <div className="text-xs text-gray-500">{new Date(l.updated_at).toLocaleString('ar-DZ')}</div>
            <a className="btn-gold rounded-xl px-4 py-2 text-sm" target="_blank" rel="noopener noreferrer" href={waOf(l.phone)} onClick={() => !l.contacted && mark(l, true)}>واتساب</a>
            <a className="btn-ghost" href={`tel:${l.phone}`} onClick={() => !l.contacted && mark(l, true)}>اتصال</a>
            <button className="btn-ghost" onClick={() => mark(l, !l.contacted)}>{l.contacted ? 'إعادة' : '✔ تم'}</button>
            <button className="btn-ghost !border-red-500/40 !text-red-300" onClick={() => block(l)} aria-label="حظر">⛔</button>
            <button className="text-gray-500 px-2" onClick={() => del(l)} aria-label="حذف">✕</button>
          </div>
        ))}
        {!list.length && <p className="text-center text-gray-500 py-10">لا توجد طلبات متروكة 🎉</p>}
      </div>
    </div>
  );
}
