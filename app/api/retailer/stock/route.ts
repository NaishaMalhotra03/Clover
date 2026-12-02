import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
export async function PATCH(req: NextRequest) {
 const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, ''); const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if (!token || !url || !key) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });
 const db=createClient(url,key,{global:{headers:{Authorization:`Bearer ${token}`}}}); const body=await req.json().catch(()=>null);
 if (!body?.variant_id || !['in_stock','low_stock','out_of_stock'].includes(body?.stock_status)) return NextResponse.json({error:'A valid variant and stock status are required.'},{status:400});
 const {error}=await db.from('product_variants').update({stock_status:body.stock_status,updated_at:new Date().toISOString()}).eq('id',body.variant_id);
 if(error)return NextResponse.json({error:error.message},{status:400}); return NextResponse.json({ok:true});
}
