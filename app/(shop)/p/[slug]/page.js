import { notFound } from 'next/navigation';
import { getProductBySlug, getSettings } from '@/lib/data';
import { SITE_URL } from '@/lib/site';
import ProductPage from '@/components/ProductPage';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const p = await getProductBySlug(params.slug);
  if (!p) return {};
  const img = p.images?.[0] || '/logo-512.webp';
  return {
    title: p.name, description: (p.description || '').slice(0, 160),
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: { title: p.name, description: (p.description || '').slice(0, 160), images: [img] }
  };
}

export default async function Page({ params }) {
  const [product, settings] = await Promise.all([getProductBySlug(params.slug), getSettings()]);
  if (!product) notFound();

  // بيانات منظّمة لمحركات البحث (Google Shopping)
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: product.description,
    image: (product.images || []).length ? product.images : [`${SITE_URL}/logo-512.webp`], sku: product.slug,
    brand: { '@type': 'Brand', name: settings.brand },
    offers: {
      '@type': 'Offer', url: `${SITE_URL}/p/${product.slug}`, priceCurrency: 'DZD', price: product.unit_price,
      availability: product.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'
    }
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <ProductPage product={product} settings={settings} />
    </>
  );
}
