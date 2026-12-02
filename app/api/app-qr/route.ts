import {NextRequest,NextResponse} from 'next/server';
import QRCode from '@/lib/vendor/qr';
import {downloadLink,isLocalHost} from '@/lib/app-links';
export const dynamic='force-dynamic';
export function GET(request:NextRequest){
 const target=downloadLink(request.nextUrl.origin,process.env.NEXT_PUBLIC_SITE_URL);
 const url=new URL(target);
 if(url.protocol!=='https:'||isLocalHost(url.hostname))return NextResponse.json({error:'Public HTTPS URL required'},{status:404});
 const qr=new QRCode(-1,0);qr.addData(target);qr.make();const n=qr.getModuleCount();let d='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${d}" fill="#09234d"/></svg>`;
 return new NextResponse(svg,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store'}});
}
