import { getSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'الضمان والإرجاع' };

export default async function Policy() {
  const s = await getSettings();
  const days = s.warranty_days;
  return (
    <main className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl gold-text text-center">الضمان وسياسة الإرجاع</h1>
      <div className="rule max-w-[12rem] mx-auto my-5">◆</div>
      <div className="glass frame rounded-3xl p-6 sm:p-8 leading-8 text-gray-300 whitespace-pre-line">
        {s.policy || `• الدفع عند الاستلام: عاين طلبك أمام عامل التوصيل ثم ادفع.\n• الاستبدال أو الاسترجاع خلال ${days} أيام من الاستلام إن كان المنتج غير مطابق لما عُرض أو به عيب.\n• يجب أن يكون المنتج بحالته الأصلية وغلافه.\n• للتواصل: عبر واتساب أو وسائل التواصل المذكورة أسفل الصفحة.`}
      </div>
    </main>
  );
}
