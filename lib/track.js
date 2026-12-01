// أحداث التتبع (Meta Pixel + TikTok Pixel) — آمنة إن لم تكن البكسلات مفعّلة
const CUR = 'DZD';
const safe = fn => { try { fn(); } catch (e) { /* تجاهل */ } };

export function trackViewContent(p) {
  safe(() => {
    window.fbq?.('track', 'ViewContent', { content_name: p.name, content_ids: [p.id], content_type: 'product', value: p.unit_price, currency: CUR });
    window.ttq?.track('ViewContent', { content_id: p.id, content_name: p.name, content_type: 'product', value: p.unit_price, currency: CUR });
  });
}

export function trackInitiateCheckout(p) {
  safe(() => {
    window.fbq?.('track', 'InitiateCheckout', { content_name: p.name, content_ids: [p.id], value: p.unit_price, currency: CUR });
    window.ttq?.track('InitiateCheckout', { content_id: p.id, content_name: p.name, value: p.unit_price, currency: CUR });
  });
}

// عند نجاح تسجيل الطلب (الدفع عند الاستلام)
export function trackPurchase(p, qty, value) {
  safe(() => {
    window.fbq?.('track', 'Purchase', { content_name: p.name, content_ids: [p.id], content_type: 'product', num_items: qty, value, currency: CUR });
    window.ttq?.track('CompletePayment', { content_id: p.id, content_name: p.name, content_type: 'product', quantity: qty, value, currency: CUR });
  });
}
