export const metadata = {
  title: 'لوحة التحكم', robots: { index: false, follow: false },
  manifest: '/admin/manifest.webmanifest',
  icons: { icon: '/favicon.png', apple: '/icon-192.png' },
  appleWebApp: { capable: true, title: 'MS Admin', statusBarStyle: 'black-translucent' }
};

export default function AdminLayout({ children }) {
  return <div className="min-h-screen">{children}</div>;
}
