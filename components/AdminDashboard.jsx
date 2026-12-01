'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { api } from './admin/shared';
import Wordmark from './Wordmark';

// كل تبويب يُحمَّل عند فتحه فقط ← لوحة خفيفة
const Stats = dynamic(() => import('./admin/Stats'));
const Orders = dynamic(() => import('./admin/Orders'));
const Leads = dynamic(() => import('./admin/Leads'));
const Products = dynamic(() => import('./admin/Products'));
const Coupons = dynamic(() => import('./admin/Coupons'));
const Expenses = dynamic(() => import('./admin/Expenses'));
const Blocked = dynamic(() => import('./admin/Blocked'));
const Settings = dynamic(() => import('./admin/Settings'));

const TABS = [
  ['stats', '📈 نظرة عامة'], ['orders', '📦 الطلبيات'], ['leads', '📞 المتروكة'], ['products', '🛍️ المنتجات'],
  ['coupons', '🏷️ الخصومات'], ['expenses', '💸 المصاريف'], ['blocked', '⛔ المحظورون'], ['settings', '⚙️ الإعدادات']
];

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState('stats');
  const logout = async () => { await api('/api/admin/logout', { method: 'POST' }).catch(() => {}); router.replace('/admin/login'); };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-128.webp" alt="" width="40" height="40" className="rounded-full" />
          <Wordmark className="text-sm sm:text-lg whitespace-nowrap" />
        </div>
        <div className="flex gap-2 shrink-0">
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn-ghost">المتجر ↗</a>
          <button onClick={logout} className="btn-ghost !border-red-500/40 !text-red-300">خروج</button>
        </div>
      </div>
      <nav className="flex gap-2 overflow-x-auto pb-3 mb-4 border-b border-gold-500/15" aria-label="أقسام اللوحة">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 ${tab === k ? 'btn-gold rounded-xl px-4 py-2 text-sm' : 'btn-ghost'}`}>{l}</button>
        ))}
      </nav>
      {tab === 'stats' && <Stats goto={setTab} />}
      {tab === 'orders' && <Orders />}
      {tab === 'leads' && <Leads />}
      {tab === 'products' && <Products />}
      {tab === 'coupons' && <Coupons />}
      {tab === 'expenses' && <Expenses />}
      {tab === 'blocked' && <Blocked />}
      {tab === 'settings' && <Settings />}
    </div>
  );
}
