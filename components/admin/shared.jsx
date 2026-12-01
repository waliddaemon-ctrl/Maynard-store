export const STATUS = {
  new: ['جديدة', 'bg-blue-500/20 text-blue-300'],
  confirmed: ['مؤكدة', 'bg-green-500/20 text-green-300'],
  shipping: ['قيد التوصيل', 'bg-yellow-500/20 text-yellow-300'],
  delivered: ['تم التسليم', 'bg-emerald-500/20 text-emerald-300'],
  returned: ['مرتجعة', 'bg-orange-500/20 text-orange-300'],
  cancelled: ['ملغاة', 'bg-red-500/20 text-red-300']
};
export const fmt = n => new Intl.NumberFormat('ar-DZ').format(n || 0) + ' دج';
export const waOf = phone => `https://wa.me/213${String(phone).slice(1)}`;

export async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  const j = await res.json().catch(() => ({}));
  if (res.status === 401) { window.location.href = '/admin/login'; throw new Error('انتهت الجلسة'); }
  if (!res.ok) throw new Error(j.error || 'حدث خطأ');
  return j;
}

export function L({ t, children }) {
  return <label className="block"><span className="text-sm text-gray-300 mb-1 block">{t}</span>{children}</label>;
}
