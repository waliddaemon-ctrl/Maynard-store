import { db } from '@/lib/supabase';
import { admin, json, HttpError, int, str } from '@/lib/adminApi';
import { getSettings } from '@/lib/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = admin(async () => json({ settings: await getSettings() }));

const url = (v, label) => {
  const s = str(v, 200);
  if (s && !/^https:\/\/[^\s]+$/i.test(s)) throw new HttpError(`رابط ${label} يجب أن يبدأ بـ https://`);
  return s;
};

export const PUT = admin(async req => {
  const b = await req.json().catch(() => ({}));

  // المعرّفات تُحقن داخل سكربت في الصفحة، لذلك نقبل أرقاماً/حروفاً فقط (يمنع حقن الأكواد)
  const meta = str(b.meta_pixel_id, 30);
  const tiktok = str(b.tiktok_pixel_id, 40);
  if (meta && !/^\d{6,20}$/.test(meta)) throw new HttpError('Meta Pixel ID أرقام فقط (6–20 رقماً)');
  if (tiktok && !/^[A-Za-z0-9]{8,40}$/.test(tiktok)) throw new HttpError('TikTok Pixel ID حروف إنجليزية وأرقام فقط');
  const whatsapp = str(b.whatsapp, 20).replace(/\D/g, '');
  if (whatsapp && !/^\d{8,15}$/.test(whatsapp)) throw new HttpError('رقم واتساب بالصيغة الدولية، مثال: 213550123456');

  const zones = {};
  for (const z of ['A', 'B', 'C', 'D', 'E']) {
    const v = b.shipping_zones?.[z];
    const home = Math.round(Number(v?.[0])), desk = Math.round(Number(v?.[1]));
    if (!(home >= 0 && home <= 100000 && desk >= 0 && desk <= 100000)) throw new HttpError(`أسعار التوصيل للفئة ${z} غير صالحة`);
    zones[z] = [home, desk];
  }

  const row = {
    id: 1, brand: str(b.brand, 60) || "MAYNARD'S STORE", tagline: str(b.tagline, 160), signature: str(b.signature, 80),
    whatsapp, warranty_days: Math.min(365, int(b.warranty_days)),
    meta_pixel_id: meta, tiktok_pixel_id: tiktok, shipping_zones: zones,
    announcement: str(b.announcement, 160), free_shipping_min: int(b.free_shipping_min),
    instagram: url(b.instagram, 'إنستغرام'), facebook: url(b.facebook, 'فيسبوك'), tiktok_url: url(b.tiktok_url, 'تيك توك'),
    policy: str(b.policy, 6000), store_open: b.store_open !== false
  };
  const { error } = await db().from('settings').upsert(row);
  if (error) throw new Error(error.message);
  return json({ ok: true });
});
