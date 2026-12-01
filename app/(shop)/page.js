import Link from 'next/link';
import { getProducts, getSettings } from '@/lib/data';
import Wordmark from '@/components/Wordmark';

export const dynamic = 'force-dynamic';
const fmt = n => new Intl.NumberFormat('ar-DZ').format(n) + ' دج';

const PILLARS = [
  ['🚚', 'توصيل لـ 58 ولاية', 'إلى باب بيتك أو أقرب مكتب'],
  ['💵', 'الدفع عند الاستلام', 'عاين طلبك ثم ادفع'],
  ['🛡️', 'ضمان الاستبدال', 'شهادة ضمان رقمية مع كل طلب']
];

export default async function Home({ searchParams }) {
  const [all, s] = await Promise.all([getProducts(), getSettings()]);
  const cats = [...new Set(all.map(p => p.category).filter(Boolean))];
  const cat = typeof searchParams?.c === 'string' ? searchParams.c : '';
  const products = cat ? all.filter(p => p.category === cat) : all;

  return (
    <main>
      {/* ===== الواجهة الملكية ===== */}
      <section className="relative overflow-hidden">
        <div className="sunburst" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 pt-14 pb-10 text-center fade-in">
          <div className="seal-orbit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-512.webp" alt={s.brand} width="240" height="240" fetchPriority="high" className="mx-auto w-48 sm:w-60 h-auto logo-glow" />
          </div>
          <h1 className="mt-6"><Wordmark name={s.brand} className="text-3xl sm:text-5xl" /></h1>
          <div className="rule max-w-sm mx-auto my-5 tracking-[.4em]">◆ EXCLUSIVE EDITION ◆</div>
          <p className="text-gray-300 max-w-xl mx-auto leading-8">{s.tagline || 'إصدارات حصرية بلمسة ملكية — تصل إلى بابك في كل ولايات الجزائر.'}</p>
          <a href="#products" className="btn-gold inline-block rounded-full px-10 py-3.5 mt-7">اكتشف الإصدارات</a>
        </div>
        <div className="max-w-5xl mx-auto px-4 pb-6 grid sm:grid-cols-3 gap-4">
          {PILLARS.map(([i, t, d]) => (
            <div key={t} className="glass frame rounded-2xl p-5 text-center">
              <div className="text-2xl mb-1">{i}</div><div className="font-bold text-gold-300">{t}</div><div className="text-xs text-gray-400 mt-1">{d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== المنتجات ===== */}
      <section id="products" className="max-w-6xl mx-auto px-4 pt-12 scroll-mt-20">
        <h2 className="text-center text-3xl gold-text">الإصدارات</h2>
        <div className="rule max-w-[12rem] mx-auto mt-3 mb-6">◆</div>

        {cats.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            <Link href="/#products" className={`chip ${!cat ? 'on' : ''}`}>الكل</Link>
            {cats.map(c => <Link key={c} href={`/?c=${encodeURIComponent(c)}#products`} className={`chip ${cat === c ? 'on' : ''}`}>{c}</Link>)}
          </div>
        )}

        {!products.length && <p className="text-center text-gray-400 py-10">لا توجد منتجات حالياً — عد قريباً.</p>}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {products.map((p, i) => {
            const sold = p.stock === 0;
            const low = p.stock !== null && p.stock > 0 && p.stock <= 5;
            const off = p.old_price > p.unit_price ? Math.round(((p.old_price - p.unit_price) / p.old_price) * 100) : 0;
            return (
              <Link key={p.id} href={`/p/${p.slug}`} className="glass frame rounded-2xl sm:rounded-3xl p-2 sm:p-3 block hover:border-gold-400/60 transition">
                <div className="aspect-[4/5] arch overflow-hidden bg-ink-700 relative">
                  {p.images?.[0]
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.images[0]} alt={p.name} className={`w-full h-full object-cover ${sold ? 'grayscale opacity-60' : ''}`} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
                    : <div className="w-full h-full flex items-center justify-center text-5xl">💎</div>}
                  <span className="absolute bottom-2 right-2 text-[10px] font-cinzel text-gold-300 bg-black/60 rounded px-1.5 py-0.5">Nº {String(i + 1).padStart(2, '0')}</span>
                  {off > 0 && !sold && <span className="absolute bottom-2 left-2 btn-gold text-[11px] rounded-full px-2 py-0.5">-{off}%</span>}
                  {sold && <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-bold">نفدت الكمية</span>}
                </div>
                <div className="p-2 sm:p-3">
                  <h3 className="font-bold text-sm sm:text-lg leading-snug">{p.name}</h3>
                  <div className="flex items-end gap-2 mt-1 flex-wrap">
                    <span className="gold-text font-bold text-lg sm:text-xl">{fmt(p.unit_price)}</span>
                    {p.old_price ? <span className="text-gray-500 line-through text-xs">{fmt(p.old_price)}</span> : null}
                  </div>
                  {low && <div className="text-[11px] text-red-300 mt-1">🔥 بقي {p.stock} فقط</div>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
