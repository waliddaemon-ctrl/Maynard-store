import { NextResponse } from 'next/server';
import { checkPassword, createSession, authConfigured, COOKIE, SESSION_MAX_AGE } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// حماية بسيطة من تخمين كلمة المرور (5 محاولات / 15 دقيقة لكل IP — في ذاكرة النسخة الحالية)
const fails = new Map();
const WINDOW = 15 * 60 * 1000;

export async function POST(req) {
  if (!authConfigured()) {
    return NextResponse.json({ error: 'اضبط ADMIN_PASSWORD و ADMIN_SECRET (32 حرفاً+) في متغيرات البيئة' }, { status: 500 });
  }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const rec = fails.get(ip);
  if (rec && rec.n >= 5 && Date.now() - rec.t < WINDOW) {
    return NextResponse.json({ error: 'محاولات كثيرة، انتظر 15 دقيقة' }, { status: 429 });
  }
  const { password } = await req.json().catch(() => ({}));
  if (!(await checkPassword(String(password ?? '')))) {
    fails.set(ip, { n: (rec && Date.now() - rec.t < WINDOW ? rec.n : 0) + 1, t: Date.now() });
    return NextResponse.json({ error: 'كلمة المرور غير صحيحة' }, { status: 401 });
  }
  fails.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createSession(), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: SESSION_MAX_AGE
  });
  return res;
}
