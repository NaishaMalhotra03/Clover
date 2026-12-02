import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
function client(req: NextRequest) {
 const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if (!token || !url || !key) return null;
 return createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } } });
}
export async function POST(req: NextRequest) {
 const db = client(req); if (!db) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });
 const body = await req.json().catch(() => null);
 if (!body?.store_id || !body?.name || !Number.isFinite(Number(body?.price))) return NextResponse.json({ error: 'Store, product name and valid price are required.' }, { status: 400 });
 const { data, error } = await db.from('products').insert({ store_id: body.store_id, name: body.name, category: body.category || 'Clothing', price: Number(body.price), description: body.description || null, images: body.image ? [body.image] : [], is_star: Boolean(body.is_star), is_published: false }).select().single();
 if (error) return NextResponse.json({ error: error.message }, { status: 400 });
 if (body.size || body.color) await db.from('product_variants').insert({ product_id: data.id, size: body.size || 'One size', color: body.color || 'Not specified', stock_status: body.stock_status || 'in_stock', quantity: 1 });
 return NextResponse.json({ product: data }, { status: 201 });
}
