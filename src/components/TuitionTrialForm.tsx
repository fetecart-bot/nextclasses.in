import { useLanguage } from '../context/LanguageContext';
import { useState, type FormEvent } from 'react';
import PasswordField from './PasswordField';
export default function TuitionTrialForm({grade,board='cbse',state='',onClose,onActivate}:{grade:number;board?:string;state?:string;onClose:()=>void;onActivate?:(email:string)=>void}) {
 const { t: translateUI, currentLanguage } = useLanguage();

 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[password,setPassword]=useState('');
 const [confirmed,setConfirmed]=useState(false),[step,setStep]=useState(1),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[complete,setComplete]=useState(false);
 async function submit(event:FormEvent) {
  event.preventDefault();setBusy(true);setMessage('');
  try {
   const response=await fetch('/api/student-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(step===1?{action:'request-code',email,grade,board,state,parentConfirmed:confirmed,language:currentLanguage.code}:{action:'verify-code',email,code,password})});
   const data=await response.json();if(!response.ok)throw new Error(data.error || 'Please try again.');
   if(step===1){if(data.codeStatus!=='not_sent')setStep(2);setMessage(data.message);}else{setComplete(true);setPassword('');setMessage(`Your trial is ready until ${new Date(data.account.trialExpiresAt).toLocaleDateString('en-IN')}. Sign in with your email and the password you chose.`);}
  }catch(error){setMessage(error instanceof Error?error.message:'Please try again.');}finally{setBusy(false);}
 }
 return <div className="mt-6 border border-orange-500 rounded-xl p-5 bg-neutral-900" role="region" aria-label={translateUI("Parent-managed tuition trial")}>
  <div className="flex justify-between gap-4"><h3 className="text-xl font-bold">{translateUI("Create a NextClasses parent account — Class")}{' '}{grade}</h3><button type="button" disabled={busy} onClick={onClose}>{translateUI("Close")}</button></div>
  <p className="text-sm text-neutral-300 mt-2">{translateUI("NCERT-based support for your selected class and board. Your account includes a 30-day trial. You can activate lifetime school tuition immediately for ₹100 once; there is no need to wait for the trial to end. Move to higher classes when promoted after activation. Entrance courses and yoga are separate. Five mentor questions, five voice replies and five short voice recordings per day. Limits reset daily in India. No card or automatic payment. Do not share children's personal details with the mentor.")}</p>
  {!complete&&<form onSubmit={submit} className="grid gap-4 mt-4 max-w-lg">
   <label className="grid gap-1">{translateUI("Parent or guardian email")}<input type="email" required maxLength={200} value={email} disabled={step===2||busy} onChange={e=>{setEmail(e.target.value);setMessage('');}} autoComplete="email" className="p-3 rounded bg-neutral-950 border border-neutral-600"/></label>
   {step===1?<label className="flex gap-2 text-sm"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{translateUI("I am 18 or older and am the parent or guardian managing this account.")}</label>:<>
    <label className="grid gap-1">{translateUI("Six-digit email code")}<input required inputMode="numeric" pattern="[0-9]{6}" value={code} onChange={e=>setCode(e.target.value)} autoComplete="one-time-code" className="p-3 rounded bg-neutral-950 border border-neutral-600"/></label>
    <PasswordField label="Choose a NextClasses password (12–128 characters)" minLength={12} value={password} onChange={setPassword}/>
    <button type="button" disabled={busy} onClick={()=>{setStep(1);setCode('');setMessage('');}} className="text-sm underline">{translateUI("Change email or request a new code")}</button>
   </>}
   <button disabled={busy} className="bg-orange-500 disabled:opacity-50 text-black rounded-xl p-3 font-bold">{busy?translateUI("Please wait…"):step===1?translateUI("Send verification code"):translateUI("Create my parent account")}</button>
  </form>}
  {step===1&&!complete&&<button type="button" disabled={!email||!confirmed||busy} onClick={()=>{setStep(2);setMessage('Use the code from your newest email. It expires after 10 minutes.');}} className="mt-3 underline text-orange-200 disabled:opacity-50">{translateUI("Already have a code? Enter it")}</button>}
  {!complete&&<a href="/student-app" className="block mt-3 underline text-orange-200">{translateUI("Already registered? Sign in")}</a>}
  <p role="status" className="mt-3 text-sm text-orange-200">{translateUI(message)}</p>
  {complete&&onActivate&&<button type="button" onClick={()=>onActivate(email)} className="block mt-4 bg-orange-500 text-black rounded-xl p-3 font-bold">{translateUI("Continue to ₹100 lifetime activation")}</button>}{complete&&<a className="inline-block mt-4 underline text-orange-300" href="/student-app">{translateUI("Open student sign in")}</a>}
 </div>;
}
