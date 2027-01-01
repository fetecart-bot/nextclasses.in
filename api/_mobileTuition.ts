import crypto from 'node:crypto';
import {passwordHash,supabaseRequest} from './_supabase.js';
import {mobileNumber,loginIdentifier} from './_mobileIdentity.js';
import {validSchoolBoard} from '../src/data/schoolBoards.js';
import {EMAIL_FROM,SUPPORT_EMAIL} from '../src/emailIdentity.js';
const validPassword=(p:string)=>p.length>=12&&p.length<=128&&p.trim()===p;
const recoveryCode=()=>crypto.randomBytes(20).toString('hex').toUpperCase().match(/.{1,8}/g)!.join('-');
export default async function mobileTuition(req:any,res:any){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 const secret=process.env.CREDENTIAL_SECRET||process.env.RAZORPAY_KEY_SECRET;
 if(!secret)return res.status(503).json({error:'Account service is temporarily unavailable.'});
 const action=String(req.body?.action||''),password=String(req.body?.password||'');
 const fingerprint=crypto.createHmac('sha256',secret).update('signup-network:'+String(req.headers?.['x-vercel-forwarded-for']||req.headers?.['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim()).digest('hex');
 const hashRecovery=(mobile:string,code:string)=>crypto.createHmac('sha256',secret).update('school-recovery:'+mobile+':'+code.replace(/[-\s]/g,'').toUpperCase()).digest('hex');
 try{
  if(action==='create-mobile-account'){
   if(process.env.NEXTCLASSES_TRIAL_ENABLED!=='true')return res.status(503).json({error:'Registration is temporarily unavailable.'});
   const mobile=mobileNumber(req.body.mobile),grade=Number(req.body.grade),board=String(req.body.board||'cbse'),state=String(req.body.state||'');
   if(!mobile)return res.status(400).json({error:'Enter a 10-digit Indian mobile number. No SMS OTP is needed.'});
   if(!validPassword(password)||req.body.parentConfirmed!==true||!Number.isInteger(grade)||grade<5||grade>12||!validSchoolBoard(board,state))return res.status(400).json({error:'Choose your class and board, confirm you are the adult parent, and use a password of 12–128 characters.'});
   const code=recoveryCode();
   const account=await supabaseRequest('rpc/create_mobile_tuition_account',{method:'POST',body:JSON.stringify({p_mobile:mobile,p_grade:grade,p_board:board,p_state:state,p_password_hash:passwordHash(password),p_recovery_hash:hashRecovery(mobile,code),p_network_hash:fingerprint})});
   if(!account)return res.status(409).json({error:'This mobile number cannot create a new account. If you already registered, sign in or recover your password. Otherwise contact support.'});
   return res.status(200).json({account,recoveryCode:code,message:'Your account is ready. Save your private recovery code before continuing. No email or SMS OTP is needed.'});
  }
  if(action==='recover-mobile-account'){
   const mobile=mobileNumber(req.body.mobile),code=String(req.body.recoveryCode||'').replace(/[-\s]/g,'');
   if(!mobile||!validPassword(password)||!/^[a-fA-F0-9]{40}$/.test(code))return res.status(400).json({error:'Enter your mobile number, private recovery code and a new password of 12–128 characters.'});
   const next=recoveryCode();
   const changed=await supabaseRequest('rpc/recover_mobile_tuition_account',{method:'POST',body:JSON.stringify({p_mobile:mobile,p_recovery_hash:hashRecovery(mobile,code),p_password_hash:passwordHash(password),p_next_recovery_hash:hashRecovery(mobile,next),p_network_hash:fingerprint})});
   if(changed!==true)return res.status(400).json({error:'Recovery details could not be verified. Check your saved code or contact support. A mobile number alone cannot reset your password.'});
   return res.status(200).json({recoveryCode:next,message:'Password changed. The old recovery code no longer works. Save this new private code.'});
  }
  if(!['request-contact-email','confirm-contact-email'].includes(action))return res.status(400).json({error:'Unknown account action.'});
  const identifier=loginIdentifier(req.body.identifier),pattern=encodeURIComponent(identifier.replace(/([\\%_*])/g,'\\$1'));
  const rows=await supabaseRequest(`students?or=(username.ilike.${pattern},email.eq.${encodeURIComponent(identifier)})&active=eq.true&limit=1`),student=rows?.[0];
  if(!student?.mobile_login||student.password_hash!==passwordHash(password))return res.status(401).json({error:'Please sign in again.'});
  const email=String(req.body.email||'').trim().toLowerCase();
  if(email.length>200||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Enter your own email address, for example name@gmail.com.'});
  const hashCode=(code:string)=>crypto.createHmac('sha256',secret).update('school-contact:'+student.id+':'+email+':'+code).digest('hex');
  if(action==='request-contact-email'){
   if(req.body.emailConsent!==true)return res.status(400).json({error:'Choose email delivery only if you want daily materials at this address.'});
   if(!process.env.RESEND_API_KEY)return res.status(503).json({error:'Email delivery is temporarily unavailable. Your portal still works.'});
   const code=String(crypto.randomInt(100000,1000000));
   const accepted=await supabaseRequest('rpc/request_mobile_contact_email',{method:'POST',body:JSON.stringify({p_student_id:student.id,p_password_hash:student.password_hash,p_email:email,p_code_hash:hashCode(code)})});
   if(accepted!==true)return res.status(429).json({error:'A new code was not sent. Wait a minute and check the newest email, or contact support.'});
   if(await supabaseRequest('rpc/reserve_trial_email_slot',{method:'POST',body:'{}'})!==true)return res.status(503).json({error:'Email delivery is busy. Your portal still works; please try later.'});
   const hi=req.body.language==='hi';
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:EMAIL_FROM,reply_to:SUPPORT_EMAIL,to:[email],subject:hi?'NextClasses: ईमेल जोड़ने का कोड':'NextClasses: confirm your email for lessons',text:hi?`आपका कोड: ${code}\n\nयह 10 मिनट तक मान्य है। NextClasses पोर्टल पर वापस जाकर भरें। पुष्टि के बाद इस ईमेल पर पढ़ाई की सामग्री मिलेगी। कोड किसी को न बताएँ। अनुरोध आपने नहीं किया तो अनदेखा करें।`:`Your code: ${code}\n\nValid for 10 minutes. Enter it in your NextClasses portal to receive study-material emails. Never share this code. Ignore this email if you did not request it.`}),signal:AbortSignal.timeout(15000)});
   const sent:any=await response.json().catch(()=>({}));if(!response.ok||!sent.id)throw new Error('Email rejected');
   return res.status(200).json({message:'Check your email and enter the six-digit code here. Your portal access is unchanged.'});
  }
  const code=String(req.body.code||'');
  if(!/^\d{6}$/.test(code))return res.status(400).json({error:'Enter the six-digit email code.'});
  const confirmed=await supabaseRequest('rpc/confirm_mobile_contact_email',{method:'POST',body:JSON.stringify({p_student_id:student.id,p_password_hash:student.password_hash,p_email:email,p_code_hash:hashCode(code)})});
  if(confirmed!==true)return res.status(400).json({error:'The email code is invalid, expired or cannot be used for this account. Request a new code or contact support.'});
  return res.status(200).json({email,message:'Email confirmed. Future published study materials can be delivered here. Your mobile sign-in is unchanged.'});
 }catch{return res.status(503).json({error:'The account request could not be completed. Please retry shortly or contact support. No payment was taken.'});}
}
