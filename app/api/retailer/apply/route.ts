import {NextRequest,NextResponse} from 'next/server';
import {serverDb,indianPhone,callbackConfig} from '@/lib/callback-server';
export const runtime='nodejs';
export async function POST(req:NextRequest){
 const b=await req.json().catch(()=>null);const phone=indianPhone(b?.phone);const owner=String(b?.owner_name||'').trim(),store=String(b?.store_name||'').trim(),locality=String(b?.locality||'').trim();
 if(!phone||owner.length<2||owner.length>100||store.length<2||store.length>160||!locality||locality.length>100||b?.consent!==true)return NextResponse.json({error:'Enter a valid Indian WhatsApp number, shop details and consent.'},{status:400});
 const db=serverDb();if(!db)return NextResponse.json({error:'Retailer applications are not configured. No request was sent.'},{status:503});
 const c=callbackConfig();const {data,error}=await db.from('retailer_applications').insert({owner_name:owner,store_name:store,phone,locality,category:String(b.category||'').slice(0,100),notes:String(b.notes||'').slice(0,500),callback_consent:true,callback_status:c?'awaiting_message':'manual',callback_requested_at:c?new Date().toISOString():null}).select('callback_token').single();
 if(error)return NextResponse.json({error:error.code==='23505'?'A callback was already requested for this number today. Please use the original WhatsApp chat.':'Could not save the application. Please try again.'},{status:error.code==='23505'?429:500});
 return NextResponse.json({ok:true,message:c?'Application saved. Open WhatsApp and send the prepared message from the number you provided. Approve the call permission there to receive an automated welcome call.':'Application saved for manual follow-up. Automatic WhatsApp calls are not enabled.',chatUrl:c?'https://wa.me/'+c.from.replace(/\D/g,'')+'?text='+encodeURIComponent('CLOVER CALLBACK '+data.callback_token):null});
}
