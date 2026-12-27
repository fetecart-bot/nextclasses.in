import { EMAIL_FROM, SUPPORT_EMAIL } from '../src/emailIdentity.js';
import { supabaseRequest } from './_supabase.js';
// Receipt only: never reset credentials or send passwords for an existing account.
export async function sendTuitionLifetimeReceipt(studentId:string,paymentId:string) {
 const rows=await supabaseRequest(`students?id=eq.${encodeURIComponent(studentId)}&active=eq.true&limit=1`),student=rows?.[0];
 if(!student?.email || student.account_kind!=='tuition_lifetime')return false;
 const reference=`tuition-lifetime:${paymentId}`;
 const prior=await supabaseRequest(`delivery_logs?student_id=eq.${encodeURIComponent(studentId)}&channel=eq.email&status=eq.sent&provider_reference=eq.${encodeURIComponent(reference)}&limit=1`);
 if(prior?.length)return true;
 if(!process.env.RESEND_API_KEY)return false;
 const text=`Hello,\n\nYour ₹100 one-time payment for NextClasses lifetime school tuition is confirmed.\nPayment reference: ${paymentId}\n\nKeep using your existing email/username and password at https://www.nextclasses.in/student-app . In your portal, select your higher class when promoted; no additional school tuition payment is needed.\n\nThe plan includes all offered school subjects for Classes 5–12, with NCERT-based support for CBSE and state-board students. State-specific subjects, chapter order and exam patterns may differ. Five mentor questions, five voice replies and five short voice recordings are available per day; limits reset daily in India.\n\nEntrance courses and live yoga are separate. There is no monthly renewal or recurring school tuition charge.\n\nFor help: ${SUPPORT_EMAIL} | Tara +91 80 6426 2009`;
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':reference},body:JSON.stringify({from:EMAIL_FROM,reply_to:SUPPORT_EMAIL,to:[student.email],subject:'₹100 payment confirmed — lifetime school tuition',text}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)return false;
 await supabaseRequest('delivery_logs',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({student_id:studentId,channel:'email',status:'sent',provider_reference:reference})});
 return true;
}
