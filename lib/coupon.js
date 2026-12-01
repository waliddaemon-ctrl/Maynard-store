import { couponDiscount } from './pricing';

// يتحقق من الكود ويرجع قيمة الخصم (يُستعمل في معاينة الزبون وعند تسجيل الطلب)
export async function checkCoupon(supa, rawCode, subtotal) {
  const code = String(rawCode ?? '').trim().toUpperCase();
  if (!code) return { ok: true, discount: 0, code: null };
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { ok: false, error: 'كود الخصم غير صالح' };
  const { data: c } = await supa.from('coupons').select('*').eq('code', code).maybeSingle();
  if (!c || !c.is_active) return { ok: false, error: 'كود الخصم غير صالح' };
  if (c.expires_at && new Date(c.expires_at) < new Date()) return { ok: false, error: 'انتهت صلاحية كود الخصم' };
  if (c.max_uses > 0 && c.used_count >= c.max_uses) return { ok: false, error: 'استُنفد هذا الكود' };
  if (subtotal < c.min_total) return { ok: false, error: `الحد الأدنى لاستعمال الكود ${c.min_total} دج` };
  return {
    ok: true, code, discount: couponDiscount(c, subtotal),
    label: c.kind === 'percent' ? `${c.value}%` : `${c.value} دج`
  };
}
