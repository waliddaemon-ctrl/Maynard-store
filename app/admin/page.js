import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifySession } from '@/lib/auth';
import AdminDashboard from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // طبقة حماية ثانية بجانب الـ middleware
  if (!(await verifySession(cookies().get(COOKIE)?.value))) redirect('/admin/login');
  return <AdminDashboard />;
}
