import { EMAIL_FROM, SUPPORT_EMAIL } from '../src/emailIdentity.js';
import crypto from 'node:crypto';
import { validSchoolBoard } from '../src/data/schoolBoards.js';
import { passwordHash, supabaseRequest } from './_supabase.js';

export function tuitionVerificationEmail(code:string,grade:number,language?:string) {
 if(!/^\d{6}$/.test(code))throw new Error('Invalid verification code format');
 const hi=language==='hi';
 const subject=hi?'NextClasses: आपका 6 अंकों का कोड':'NextClasses: your 6-digit sign-up code';
 const text=hi?`आपका NextClasses कोड है: ${code}\n\nयह कोड 10 मिनट तक मान्य है। कक्षा ${grade} के लिए खाता बनाने वाली वेबसाइट के टैब पर वापस जाकर इसे भरें। सबसे नए ईमेल का कोड ही इस्तेमाल करें। कोड या पासवर्ड किसी को न बताएँ। अगर आपने यह अनुरोध नहीं किया, तो इस ईमेल को अनदेखा करें। कोई भुगतान नहीं लिया गया है।\n\nसहायता: ${SUPPORT_EMAIL}`:`Your NextClasses code is: ${code}\n\nIt expires in 10 minutes. Return to the website tab where you requested a parent-managed Class ${grade} account and enter this code. Use the newest email only. Never share the code or your password. If you did not request this, ignore this email. No payment has been taken.\n\nHelp: ${SUPPORT_EMAIL}`;
 const html=`<div lang="${hi?'hi':'en'}" style="font-family:Arial,sans-serif;max-width:520px;padding:24px;color:#193443"><h2>NextClasses</h2><p>${hi?'आपका 6 अंकों का कोड':'Your 6-digit sign-up code'}</p><p style="font-size:36px;letter-spacing:6px;font-weight:bold">${code}</p><p>${hi?'10 मिनट तक मान्य। वेबसाइट के उसी टैब पर वापस जाकर सबसे नया कोड भरें।':'Valid for 10 minutes. Return to the same website tab and enter the newest code.'}</p><p>${hi?'कोड या पासवर्ड किसी को न बताएँ। अनुरोध आपने नहीं किया तो इस ईमेल को अनदेखा करें।':'Never share this code or your password. Ignore this email if you did not request it.'}</p><p>${SUPPORT_EMAIL}</p></div>`;
 return {subject,text,html};
}

export default async function handler(req:any,res:any) {
 res.setHeader('Cache-Control','no-store');
 if(req.method==='GET') return res.status(200).json({mobileAvailable:process.env.NEXTCLASSES_TRIAL_ENABLED==='true' && Boolean(process.env.CREDENTIAL_SECRET || process.env.RAZORPAY_KEY_SECRET),lifetimeAvailable:process.env.NEXTCLASSES_TUITION_LIFETIME_ENABLED==='true' && Boolean((process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID) && process.env.RAZORPAY_KEY_SECRET),available:process.env.NEXTCLASSES_TRIAL_ENABLED==='true' && Boolean((process.env.CREDENTIAL_SECRET || process.env.RAZORPAY_KEY_SECRET) && process.env.RESEND_API_KEY)});
 if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
 if(process.env.NEXTCLASSES_TRIAL_ENABLED!=='true') return res.status(503).json({error:'Online trial registration is being prepared. Please contact support on +91 8792134951.'});
 const secret=process.env.CREDENTIAL_SECRET || process.env.RAZORPAY_KEY_SECRET;
 if(!secret || !process.env.RESEND_API_KEY) return res.status(503).json({error:'Trial registration is temporarily unavailable.'});
 const email=String(req.body?.email || '').trim().toLowerCase();
 if(email.length>200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({error:'Enter your own parent or guardian email address.'});
 const hash=(code:string)=>crypto.createHmac('sha256',secret).update('tuition-trial:'+email+':'+code).digest('hex');
 try {
  if(req.body?.action==='request-code') {
   const grade=Number(req.body.grade),board=String(req.body.board || 'cbse'),state=String(req.body.state || '');
   if(!validSchoolBoard(board,state))return res.status(400).json({error:'Choose CBSE, or choose State syllabus and your state. Materials are NCERT-based support.'});
   if(!Number.isInteger(grade) || grade<5 || grade>12 || req.body.parentConfirmed!==true) return res.status(400).json({error:'Choose Classes 5–12 and confirm you are the adult parent or guardian.'});
   const code=String(crypto.randomInt(100000,1000000));
   const accepted=await supabaseRequest('rpc/request_school_tuition_trial',{method:'POST',body:JSON.stringify({p_email:email,p_grade:grade,p_code_hash:hash(code),p_board:board,p_state:state})});
   if(!accepted)return res.status(200).json({codeStatus:'not_sent',message:'A new code was not sent. If you requested one recently, use the newest email or wait before retrying. Check Spam and Promotions. Existing accounts should sign in or reset their password.'});
   if(accepted) {
    if (await supabaseRequest('rpc/reserve_trial_email_slot',{method:'POST',body:'{}'}) !== true) throw new Error('Daily email budget reached');
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`tuition-code:${hash(code)}`},body:JSON.stringify({from:EMAIL_FROM,reply_to:SUPPORT_EMAIL,to:[email],...tuitionVerificationEmail(code,grade,req.body?.language)}),signal:AbortSignal.timeout(15000)});
    const result:any=await response.json().catch(()=>({}));
    if(!response.ok || !result.id){console.error('tuition-verification-email',{providerStatus:response.status,code:String(result.name || 'email_rejected')});throw new Error('mail');}
    await supabaseRequest('delivery_logs',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({channel:'email',status:'sent',provider_reference:result.id,error_message:null})}).catch(()=>console.error('tuition-verification-email-log',{code:'log_unavailable'}));
   }
   // Do not reveal whether this address already belongs to a paid student.
   return res.status(200).json({codeStatus:'sent',message:'Your code email was sent. Use the newest email within 10 minutes. Check Spam and Promotions if it is not in your inbox. Wait at least a minute before requesting another code.'});
  }
  if(req.body?.action==='verify-code') {
   const code=String(req.body.code || ''),password=String(req.body.password || '');
   if(!/^\d{6}$/.test(code) || password.length<12 || password.length>128 || password.trim()!==password) return res.status(400).json({error:'Enter the six-digit code and a password of 12–128 characters without spaces at the ends.'});
   const account=await supabaseRequest('rpc/claim_school_tuition_trial',{method:'POST',body:JSON.stringify({p_email:email,p_code_hash:hash(code),p_password_hash:passwordHash(password)})});
   if(!account) return res.status(400).json({error:'The code is invalid, expired, or this email is not eligible for a new trial. Please request a fresh code or contact support.'});
   return res.status(200).json({account,message:'Your 30-day trial is ready. Sign in using your email and the password you chose.'});
  }
  return res.status(400).json({error:'Unknown trial action'});
 } catch { return res.status(503).json({error:'Trial registration could not be completed. Please retry shortly or contact support.'}); }
}
