import {NextRequest,NextResponse} from 'next/server';
import {getSupabase} from '@/lib/supabase';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 const city=req.nextUrl.searchParams.get('city'), slug=req.nextUrl.searchParams.get('slug');
 const db=getSupabase();
 if(!db)return NextResponse.json({stores:[],source:'unconfigured'});
 let q=db.from('stores').select('id,slug,name,description,address,landmark,phone,whatsapp,latitude,longitude,google_place_id,location_verified,cover_image,storefront_photos,localities!inner(name,cities!inner(name,state,slug))').eq('verified',true).eq('is_active',true).eq('location_verified',true);
 if(city)q=q.eq('localities.cities.slug',city);if(slug)q=q.eq('slug',slug);
 const {data,error}=await q.order('name').limit(200);
 if(error)return NextResponse.json({error:'Store directory could not be loaded. Check migrations 006 and 007 and database configuration.'},{status:500});
 return NextResponse.json({source:'supabase',stores:(data||[]).map((s:any)=>({id:s.id,slug:s.slug,name:s.name,description:s.description,address:s.address,landmark:s.landmark,latitude:s.latitude,longitude:s.longitude,placeId:s.google_place_id,locationVerified:s.location_verified,locality:s.localities?.name,city:s.localities?.cities?.name,state:s.localities?.cities?.state,photos:[...new Set([s.cover_image,...(s.storefront_photos||[])].filter(Boolean))],phone:s.phone,whatsapp:s.whatsapp}))});
}
