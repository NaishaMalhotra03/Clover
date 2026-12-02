import type { Product } from '@/lib/demo-data';
export function normalizeProduct(row: any): Product {
  if (row?.store && typeof row.store === 'string') return row as Product;
  const store = Array.isArray(row?.stores) ? row.stores[0] : row?.stores || {};
  const variants = (row?.product_variants || []).filter((v: any) => v.stock_status !== "out_of_stock" && Number(v.quantity ?? 1) > Number(v.reserved_quantity ?? 0));
  const statuses = variants.map((v: any) => v.stock_status);
  return {
    id: row.id, name: row.name, category: row.category || 'Clothing', price: Number(row.price || 0),
    oldPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    image: row.images?.[0] || '',
    city: store.localities?.cities?.name || 'Vellore', cityState: store.localities?.cities?.state || 'Tamil Nadu', store: store.name || 'Local store', locality: store.localities?.name || store.locality || 'Vellore', distance: row.distance_m != null && Number.isFinite(Number(row.distance_m)) ? Number(row.distance_m) / 1000 : undefined,
    sizes: [...new Set(variants.map((v: any) => v.size))] as string[], colors: [...new Set(variants.map((v: any) => v.color))] as string[],
    stock: statuses.includes('in_stock') ? 'in_stock' : statuses.includes('low_stock') ? 'low_stock' : 'out_of_stock',
    isStar: Boolean(row.is_star), material: row.material || '', fit: row.fit || '',
    storeLatitude: store.latitude == null ? undefined : Number(store.latitude), storeLongitude: store.longitude == null ? undefined : Number(store.longitude), storePlaceId: store.google_place_id || undefined, storeAddress: store.address || undefined, storeLocationVerified: Boolean(store.location_verified),
    storePhone: String(store.whatsapp || store.phone || '').replace(/\D/g, ''), storeSlug: store.slug || store.id || ''
  };
}
