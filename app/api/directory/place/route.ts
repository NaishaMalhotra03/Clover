import {NextRequest,NextResponse} from 'next/server';
import {velloreDirectory} from '@/lib/vellore-directory';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store, max-age=0'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
// Best-effort per-process quota guard; set project-level Google quota limits before deployment.
let windowStart=0,count=0;
export async function GET(req:NextRequest){
 const id=req.nextUrl.searchParams.get('id');
 if(!velloreDirectory.some(s=>s.id===id))return reply({error:'Unknown directory entry.'},404);
 const key=process.env.GOOGLE_PLACES_API_KEY;
 if(!key)return reply({error:'Shop photos are available on Google Maps. In-app photos require the Google Places API to be configured.'},503);
 if(Date.now()-windowStart>60000){windowStart=Date.now();count=0;}
 if(++count>30)return reply({error:'Photo request limit reached. Please use Google Maps or try again shortly.'},429);
 try{
  const base='https://places.googleapis.com/v1/';
  const d=await fetch(base+'places/'+encodeURIComponent(id!),{headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'id,displayName,formattedAddress,googleMapsUri,businessStatus,photos'},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!d.ok)return reply({error:'Google Places is unavailable or needs configuration. View the listing on Google Maps.'},502);
  const place=await d.json();
  const photo=place.photos?.[0];
  let image:null|{uri:string;authors:unknown[];source:string|null;report:string|null}=null;
  if(photo&&typeof photo.name==='string'&&photo.name.startsWith('places/'+id+'/photos/')&&/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(photo.name)){
   const r=await fetch(base+photo.name+'/media?maxWidthPx=800&skipHttpRedirect=true',{headers:{'X-Goog-Api-Key':key},cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(r.ok){const data=await r.json();if(typeof data.photoUri==='string'&&data.photoUri.startsWith('https://')) image={uri:data.photoUri,authors:photo.authorAttributions||[],source:photo.googleMapsUri||null,report:photo.flagContentUri||null};}
  }
  return reply({name:place.displayName?.text,address:place.formattedAddress,maps:place.googleMapsUri,status:place.businessStatus,photo:image});
 }catch{return reply({error:'Unable to fetch the current listing. Open Google Maps instead.'},502);}
}
