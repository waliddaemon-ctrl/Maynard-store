import Link from 'next/link';
import { getSettings } from '@/lib/data';
import PixelScripts from '@/components/PixelScripts';
import Wordmark from '@/components/Wordmark';

export const dynamic = 'force-dynamic';

const Social = ({ href, label, children }) => href ? (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="w-10 h-10 rounded-full border border-gold-500/30 flex items-center justify-center text-gold-300 hover:bg-gold-500 hover:text-black transition">{children}</a>
) : null;

export default async function ShopLayout({ children }) {
  const s = await getSettings();
  return (
    <>
      <PixelScripts meta={s.meta_pixel_id} tiktok={s.tiktok_pixel_id} />
      {s.announcement && (
        <div className="bg-gradient-to-l from-gold-600 via-gold-500 to-gold-600 text-black text-center text-sm font-bold py-1.5 px-3">{s.announcement}</div>
      )}
      <header className="sticky top-0 z-40 bar-blur">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0 shrink" aria-label="الرئيسية">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-128.webp" alt="" width="44" height="44" className="rounded-full" />
            <Wordmark name={s.brand} className="text-sm sm:text-xl whitespace-nowrap" />
          </Link>
          <nav className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-300 shrink-0 whitespace-nowrap">
            <Link href="/#products" className="hover:text-gold-300 hidden sm:block">المتجر</Link>
            <Link href="/track" className="hover:text-gold-300">تتبّع طلبك</Link>
            <Link href="/policy" className="hover:text-gold-300 hidden sm:block">الضمان والإرجاع</Link>
            {s.whatsapp && <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-gold rounded-full px-4 py-1.5 text-xs">واتساب</a>}
          </nav>
        </div>
      </header>
      {children}
      <footer className="border-t border-gold-500/20 bg-ink-800 mt-16">
        <div className="max-w-6xl mx-auto px-4 py-12 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-128.webp" alt={s.brand} width="72" height="72" loading="lazy" className="mx-auto rounded-full logo-glow" />
          <div className="mt-4"><Wordmark name={s.brand} className="text-2xl" /></div>
          {s.tagline && <p className="text-gray-400 text-sm mt-3">{s.tagline}</p>}
          <div className="rule max-w-xs mx-auto my-6">◆</div>
          <div className="flex justify-center gap-3">
            <Social href={s.instagram} label="Instagram"><svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></svg></Social>
            <Social href={s.facebook} label="Facebook"><svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M14 8V6.5c0-.7.3-1 1-1h2V2h-3c-3 0-4 2-4 4v2H7v3.5h3V22h4v-10.5h2.8L17.5 8z" /></svg></Social>
            <Social href={s.tiktok_url} label="TikTok"><svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M16.6 2h-3.2v13.2a2.9 2.9 0 1 1-2-2.8V9.1a6.1 6.1 0 1 0 5.2 6V8.6a7.4 7.4 0 0 0 4.3 1.4V6.8A4.3 4.3 0 0 1 16.6 2z" /></svg></Social>
          </div>
          <div className="mt-5 flex justify-center gap-6 text-sm text-gray-400">
            <Link href="/#products" className="hover:text-gold-300">المتجر</Link>
            <Link href="/track" className="hover:text-gold-300">تتبّع طلبك</Link>
            <Link href="/policy" className="hover:text-gold-300">الضمان والإرجاع</Link>
          </div>
          <p className="mt-8 text-xs text-gray-500">
            © {new Date().getFullYear()} {s.brand} — جميع الحقوق محفوظة{s.signature ? <> • بتوقيع <span className="text-gold-300">{s.signature}</span></> : null}
          </p>
        </div>
      </footer>
    </>
  );
}
