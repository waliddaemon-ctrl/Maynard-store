import { db } from '@/lib/supabase';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const base = [{ url: SITE_URL, changeFrequency: 'daily', priority: 1 }, { url: `${SITE_URL}/policy`, priority: 0.3 }];
  try {
    const { data } = await db().from('products').select('slug,updated_at').eq('is_active', true);
    return [...base, ...(data || []).map(p => ({ url: `${SITE_URL}/p/${p.slug}`, lastModified: p.updated_at, changeFrequency: 'weekly', priority: 0.8 }))];
  } catch { return base; }
}
