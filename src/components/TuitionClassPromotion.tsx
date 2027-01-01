import { useLanguage } from '../context/LanguageContext';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function TuitionClassPromotion() {
 const { t: translateUI } = useLanguage();

 const {user,loginWithCredentials}=useAuth();
 const currentId=user?.enrolledCourseIds.find(id=>/^course-cbse-class-(?:[5-9]|1[0-2])$/.test(id));
 const current=currentId?Number(currentId.split('-').at(-1)):0;
 const [grade,setGrade]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 if(!user?.tuitionLifetime || !current)return null;
 async function promote() {
  if(!user || busy || !confirmed)return;
  setBusy(true);setMessage('');
  try {
   const response=await fetch('/api/student-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'promote-tuition-class',identifier:user.username||user.email,password:user.password,grade:Number(grade),promotionConfirmed:confirmed})});
   const data=await response.json();if(!response.ok)throw new Error(data.error || 'Class update unavailable.');
   const result=await loginWithCredentials(user.username||user.email,user.password||'',data.access.courseId,{serverOnly:true});
   setMessage(result.success?'Your higher class is ready. No further tuition payment is needed.':'Class updated on the server. Sign out and sign in again to refresh your lessons.');setGrade('');setConfirmed(false);
  }catch(error){setMessage(error instanceof Error?error.message:'Class update unavailable.');}finally{setBusy(false);}
 }
 return <section aria-label={translateUI("Lifetime school tuition and class promotion")} className="p-4 border-b border-cyan-700 bg-slate-900 text-white">
  <p className="font-bold">{translateUI("Lifetime school tuition active · Class")}{current}</p>
  <p className="text-sm text-slate-300 mt-1">{user.tuitionBoard==='state-ncert'?<>{translateUI(user.tuitionState || '')} · {translateUI('State-board student')} · </>:translateUI("CBSE student ·")}{translateUI("NCERT-based support. Entrance courses and yoga remain separate.")}</p>
  {current<12?<details className="mt-3"><summary className="cursor-pointer text-cyan-200 underline">{translateUI("New class after promotion")}</summary><div className="grid gap-3 mt-3 sm:grid-cols-2"><label className="text-sm grid gap-1">{translateUI("New class after promotion")}<select disabled={busy} value={grade} onChange={e=>{setGrade(e.target.value);setConfirmed(false);}} className="p-2 rounded bg-slate-950 border border-slate-600"><option value="">{translateUI("Choose a higher class")}</option>{Array.from({length:12-current},(_,i)=>current+i+1).map(g=><option key={g} value={g}>{translateUI("Class")}{' '}{g}</option>)}</select></label><div><label className="text-sm flex gap-2"><input type="checkbox" checked={confirmed} disabled={busy||!grade} onChange={e=>setConfirmed(e.target.checked)}/>{translateUI("I confirm the student has been promoted. This replaces the active school class; contact support to correct a mistake.")}</label><button type="button" disabled={busy||!grade||!confirmed} onClick={promote} className="mt-2 px-4 py-2 rounded bg-orange-500 text-black font-bold disabled:opacity-50">{busy?translateUI("Updating…"):translateUI("Move to higher class — no payment")}</button></div></div></details>:<p className="mt-2 text-sm">{translateUI("Class 12 is the highest class currently supported. Your lifetime access remains active.")}</p>}
  <p role="status" className="text-sm mt-2 text-cyan-200">{translateUI(message)}</p>
 </section>;
}
