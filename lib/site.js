// عنوان الموقع الأساسي (للـ SEO وخريطة الموقع). ضع NEXT_PUBLIC_SITE_URL بعد ربط دومينك.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
).replace(/\/$/, '');

export const BRAND = "MAYNARD'S STORE";
