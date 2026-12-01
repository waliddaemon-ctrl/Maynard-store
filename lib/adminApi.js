import { NextResponse } from 'next/server';
import { isAdminRequest } from './auth';

export const json = (data, status = 200) => NextResponse.json(data, { status });

export class HttpError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// غلاف موحّد لمسارات الإدارة: فحص الجلسة + التقاط الأخطاء
export function admin(handler) {
  return async (req, ctx) => {
    if (!(await isAdminRequest(req))) return json({ error: 'غير مصرّح' }, 401);
    try { return await handler(req, ctx); }
    catch (e) {
      if (!(e instanceof HttpError)) console.error('admin api', e);
      return json({ error: e.message || 'حدث خطأ' }, e.status || 500);
    }
  };
}

export const int = v => Math.max(0, Math.round(Number(v) || 0));
export const str = (v, n) => String(v ?? '').trim().slice(0, n);
