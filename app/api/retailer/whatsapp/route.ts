import {NextRequest,NextResponse} from 'next/server';
import {serverDb,callbackConfig,validSignature,twilioSend} from '@/lib/callback-server';
export const runtime='nodejs';
const ok=()=>new NextResponse('<Response/>',{headers:{'Content-Type':'text/xml'}});
export async function POST(req:NextRequest){
 const c=callbackConfig(),db=serverDb();if(!c||!db)return new NextResponse('Not configured',{status:503});
 const f=new URLSearchParams(await req.text());const sig=req.headers.get('x-twilio-signature')||'';
 if(!validSignature(c.origin+'/api/retailer/whatsapp',f,sig,c.token)||f.get('AccountSid')!==c.sid||f.get('To')!==c.from)return new NextResponse('Forbidden',{status:403});
 const from=f.get('From')||'',body=f.get('Body')||'';if(!/^whatsapp:\+91[6-9]\d{9}$/.test(from))return ok();const phone=from.slice(9);const cutoff=new Date(Date.now()-15*60*1000).toISOString();
 const event=f.get('MessageSid')||'';if(!/^SM[0-9a-fA-F]{32}$/.test(event))return ok();const {error:duplicate}=await db.from('callback_webhook_events').insert({message_sid:event});if(duplicate)return ok();
 const m=body.trim().match(/^CLOVER CALLBACK ([0-9a-f-]{36})$/i);
 if(m){const {data,error}=await db.from('retailer_applications').update({callback_status:'sending_permission'}).eq('callback_token',m[1]).eq('phone',phone).eq('callback_consent',true).eq('callback_status','awaiting_message').gte('callback_requested_at',cutoff).select('id').maybeSingle();if(error||!data)return ok();try{await twilioSend(c,'Messages',{From:c.from,To:from,ContentSid:c.content});await db.from('retailer_applications').update({callback_status:'awaiting_permission'}).eq('id',data.id).eq('callback_status','sending_permission');}catch{await db.from('retailer_applications').update({callback_status:'failed'}).eq('id',data.id).eq('callback_status','sending_permission');}return ok();}
 if(body!=='VOICE_CALL_REQUEST'||!['ACCEPTED','REJECTED'].includes(f.get('ButtonPayload')||''))return ok();
 const accepted=f.get('ButtonPayload')==='ACCEPTED';const {data,error}=await db.from('retailer_applications').update({callback_status:accepted?'calling':'declined'}).eq('phone',phone).eq('callback_consent',true).eq('callback_status','awaiting_permission').gte('callback_requested_at',cutoff).select('id').maybeSingle();if(error||!data||!accepted)return ok();
 try{const call=await twilioSend(c,'Calls',{From:c.from,To:from,Twiml:'<Response><Say language="en-IN">Hello, this is Clover automated welcome call. Thank you for requesting to list your store. Our onboarding team will review your application and contact you about your real shop and product catalogue. Thank you.</Say></Response>',Timeout:'25'});await db.from('retailer_applications').update({callback_status:'queued',provider_call_sid:call.sid}).eq('id',data.id).eq('callback_status','calling');}catch{await db.from('retailer_applications').update({callback_status:'failed'}).eq('id',data.id).eq('callback_status','calling');}return ok();
}
