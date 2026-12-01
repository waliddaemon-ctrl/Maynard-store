import { unstable_noStore as noStore } from 'next/cache';
import { db } from './supabase';
import { DEFAULT_ZONES } from './wilayas';

const DEFAULT_SETTINGS = {
  brand: "MAYNARD'S STORE", tagline: '', signature: '', whatsapp: '', warranty_days: 7,
  meta_pixel_id: '', tiktok_pixel_id: '', shipping_zones: DEFAULT_ZONES,
  announcement: '', free_shipping_min: 0, instagram: '', facebook: '', tiktok_url: '', policy: '', store_open: true
};

export async function getSettings() {
  noStore();
  try {
    const { data } = await db().from('settings').select('*').eq('id', 1).maybeSingle();
    return { ...DEFAULT_SETTINGS, ...(data || {}), shipping_zones: data?.shipping_zones || DEFAULT_ZONES };
  } catch (e) {
    console.error('getSettings', e.message);
    return DEFAULT_SETTINGS;
  }
}

export async function getProducts() {
  noStore();
  const { data, error } = await db().from('products').select('*').eq('is_active', true).order('sort_order', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getProductBySlug(slug) {
  noStore();
  const { data } = await db().from('products').select('*').eq('slug', slug).eq('is_active', true).maybeSingle();
  return data || null;
}
