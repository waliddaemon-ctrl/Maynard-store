export const metadata = { title: 'لوحة التحكم', robots: { index: false, follow: false } };

export default function AdminLayout({ children }) {
  return <div className="min-h-screen">{children}</div>;
}
