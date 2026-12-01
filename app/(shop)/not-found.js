import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="max-w-xl mx-auto px-4 py-24 text-center">
      <div className="font-cinzel text-7xl gold-text">404</div>
      <p className="text-gray-300 mt-4">هذه الصفحة غير موجودة أو لم تعد متاحة.</p>
      <Link href="/" className="btn-gold inline-block rounded-full px-8 py-3 mt-6">العودة للمتجر</Link>
    </main>
  );
}
