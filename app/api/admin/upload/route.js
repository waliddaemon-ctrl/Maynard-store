import { randomBytes } from 'crypto';
import { db } from '@/lib/supabase';
import { admin, json, HttpError } from '@/lib/adminApi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX = 3 * 1024 * 1024;

// يتحقق من نوع الملف الحقيقي (وليس الامتداد فقط)
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return ['image/jpeg', 'jpg'];
  if (buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a') return ['image/png', 'png'];
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return ['image/webp', 'webp'];
  return null;
}

export const POST = admin(async req => {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') throw new HttpError('لم يتم اختيار ملف');
  if (file.size > MAX) throw new HttpError('الصورة أكبر من 3MB');
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type) throw new HttpError('يُسمح بصور JPG/PNG/WebP فقط');

  const path = `${Date.now()}-${randomBytes(4).toString('hex')}.${type[1]}`;
  const supa = db();
  const { error } = await supa.storage.from('products').upload(path, buf, { contentType: type[0], cacheControl: '31536000', upsert: false });
  if (error) throw new Error('تعذّر الرفع: ' + error.message + ' — تأكد من تشغيل ملف SQL (إنشاء مخزن products)');
  const { data } = supa.storage.from('products').getPublicUrl(path);
  return json({ url: data.publicUrl });
});
