import TrackForm from '@/components/TrackForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'تتبّع طلبك' };

export default function Track({ searchParams }) {
  const ref = typeof searchParams?.ref === 'string' ? searchParams.ref.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20) : '';
  return (
    <main className="max-w-lg mx-auto px-4 py-12">
      <h1 className="text-3xl gold-text text-center">تتبّع طلبك</h1>
      <div className="rule max-w-[12rem] mx-auto my-5">◆</div>
      <TrackForm initialRef={ref} />
    </main>
  );
}
