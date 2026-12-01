import { createClient } from '@supabase/supabase-js';

let client;
// عميل بصلاحيات كاملة — يُستخدم في الخادم فقط (Server Components / API routes)
export function db() {
  if (!client) {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('متغيرات SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY غير مضبوطة');
    }
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  return client;
}
