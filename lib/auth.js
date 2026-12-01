// مصادقة اللوحة: كوكي موقّع HMAC (يعمل في Edge middleware وفي Node)
const enc = new TextEncoder();
export const COOKIE = 'admin_session';
const SESSION_MS = 7 * 24 * 3600 * 1000;

async function hmac(msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(process.env.ADMIN_SECRET || ''),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function authConfigured() {
  return !!process.env.ADMIN_PASSWORD && (process.env.ADMIN_SECRET || '').length >= 32;
}

export async function checkPassword(input) {
  if (!authConfigured()) return false;
  // نقارن البصمتين (طول ثابت) بدل النص الخام
  const [a, b] = await Promise.all([hmac('pw:' + input), hmac('pw:' + process.env.ADMIN_PASSWORD)]);
  return safeEqual(a, b);
}

export async function createSession() {
  const exp = String(Date.now() + SESSION_MS);
  return `${exp}.${await hmac(exp)}`;
}

export async function verifySession(token) {
  if (!token || !authConfigured()) return false;
  const [exp, sig] = String(token).split('.');
  if (!exp || !sig || !(+exp > Date.now())) return false;
  return safeEqual(sig, await hmac(exp));
}

export function isAdminRequest(req) {
  return verifySession(req.cookies.get(COOKIE)?.value);
}

export const SESSION_MAX_AGE = SESSION_MS / 1000;
