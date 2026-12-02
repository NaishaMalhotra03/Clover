import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export const dynamic='force-dynamic';
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get('q')?.trim() ?? '';
  const locality = params.get('locality');
  const city = params.get('city');
  const productId = params.get('id');
  const storeSlug = params.get('store');
  const category = params.get('category');
  const size = params.get('size');
  const color = params.get('color');
  const maxPrice = Number(params.get('maxPrice') || 0);
  const radius = Number(params.get('radius') || 5);
  const lat = params.get('lat'); const lng = params.get('lng');
  const db = getSupabase();
  if (!db) return NextResponse.json({products:[],source:'unconfigured',warning:'Connect Supabase to see approved inventory.'});
  let nearbyRows: any[] = [];
  if (lat && lng && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
    const { data: nearby, error: nearbyError } = await db.rpc('nearby_products', { user_lat: Number(lat), user_lng: Number(lng), radius_m: Math.max(100, Math.min(50000, radius * 1000)) });
    if (nearbyError) return NextResponse.json({ error: 'Nearby search is temporarily unavailable.' }, { status: 500 });
    nearbyRows = nearby || [];
    const ids = [...new Set(nearbyRows.map((r: any) => r.product_id))];
    if (!ids.length) return NextResponse.json({ products: [], source: 'supabase' });
  }
  let query = db.from('products').select('id,name,slug,category,price,compare_at_price,description,material,fit,is_star,images,stores!inner(id,name,slug,phone,whatsapp,latitude,longitude,address,google_place_id,location_verified,verified,is_active,localities!inner(name,cities!inner(slug,name,state))),product_variants(id,size,color,stock_status,quantity,reserved_quantity)').eq('is_published', true).eq('stores.verified', true).eq('stores.is_active',true).eq('stores.location_verified',true).eq('catalogue_approved',true);
  if(city) query=query.eq('stores.localities.cities.slug',city);
  if(productId) query=query.eq('id',productId);
  if(storeSlug) query=query.eq('stores.slug',storeSlug);
  if (lat && lng && nearbyRows.length) query = query.in('id', [...new Set(nearbyRows.map((r: any) => r.product_id))]);
  if (q) query = query.textSearch('search_document', q, { type: 'websearch', config: 'english' });
  if (locality && locality !== 'All localities') query = query.eq('stores.localities.name', locality);
  if (category && category !== 'All finds') query = query.eq('category', category);
  if (maxPrice) query = query.lte('price', maxPrice);
  const { data, error } = await query.limit(60);
  if (error) return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
  const filtered = (data ?? []).filter((p: any) => p.product_variants?.some((v: any) => v.stock_status !== 'out_of_stock' && v.quantity > v.reserved_quantity && (!size || v.size === size) && (!color || v.color === color)));
  const enriched = filtered.map((p: any) => ({ ...p, distance_m: nearbyRows.filter((r: any) => r.product_id === p.id).reduce((best: number | null, r: any) => best === null || r.distance_m < best ? r.distance_m : best, null) }));
  return NextResponse.json({ products: enriched, source: 'supabase' });
}
