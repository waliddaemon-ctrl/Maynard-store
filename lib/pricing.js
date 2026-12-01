import { getShipping } from './wilayas';

// تُستعمل في المتصفح (للعرض) وفي الخادم (للحساب الحقيقي) كي لا يختلف الرقمان أبداً
export function couponDiscount(c, subtotal) {
  if (!c) return 0;
  const d = c.kind === 'percent' ? Math.floor((subtotal * c.value) / 100) : c.value;
  return Math.max(0, Math.min(d, subtotal));
}

export function priceOrder({ bundle, wilayaCode, dtype, zones, freeShipMin = 0, discount = 0 }) {
  const subtotal = bundle.total;
  const disc = Math.max(0, Math.min(Math.round(discount) || 0, subtotal));
  const net = subtotal - disc;
  const base = wilayaCode ? getShipping(zones, wilayaCode, dtype) : null;
  const free = bundle.freeShip || (freeShipMin > 0 && net >= freeShipMin);
  const shipping = base === null ? null : free ? 0 : base;
  return { subtotal, discount: disc, net, shipping, total: net + (shipping || 0), freeByThreshold: !bundle.freeShip && free };
}
