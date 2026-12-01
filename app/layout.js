import './globals.css';
import { Cairo, Cinzel } from 'next/font/google';
import { SITE_URL, BRAND } from '@/lib/site';

const cairo = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '600', '700'], variable: '--font-cairo', display: 'swap' });
const cinzel = Cinzel({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-cinzel', display: 'swap' });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND} — Exclusive Edition`, template: `%s | ${BRAND}` },
  description: 'متجر MAYNARD\'S STORE — إصدارات حصرية بتوصيل لكل الولايات الـ58 والدفع عند الاستلام.',
  icons: { icon: '/favicon.png', apple: '/logo-512.webp' },
  manifest: '/manifest.webmanifest',
  openGraph: { type: 'website', siteName: BRAND, locale: 'ar_DZ', images: [{ url: '/logo-512.webp', width: 192, height: 192 }] },
  twitter: { card: 'summary' }
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#07070a' };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${cinzel.variable}`}>
      <body className="font-cairo antialiased">{children}</body>
    </html>
  );
}
