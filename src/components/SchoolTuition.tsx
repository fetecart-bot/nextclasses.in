import MobileTuitionSignup from './MobileTuitionSignup';
import { useLanguage } from '../context/LanguageContext';
import TuitionLifetimeCheckout from './TuitionLifetimeCheckout';
import TuitionTrialForm from './TuitionTrialForm';
import { useState, useEffect } from 'react';
import { INDIAN_STATES_AND_UTS } from '../data/schoolBoards';
import { tuitionLifetimeFee } from '../data/tuitionPricing';

export default function SchoolTuition() {
 const { t: translateUI } = useLanguage();

  const [lifetimeAvailable,setLifetimeAvailable] = useState(false);
  const [showLifetime,setShowLifetime] = useState(false);
  const [activationEmail,setActivationEmail]=useState('');
  const [mobileAvailable,setMobileAvailable]=useState(false);
  const [trialAvailable,setTrialAvailable] = useState(false);
  const [showTrial,setShowTrial] = useState(false);
  useEffect(()=>{let active=true; fetch('/api/student-login').then(r=>r.json()).then(data=>{if(active){setMobileAvailable(data.mobileAvailable===true);setTrialAvailable(data.available===true||data.mobileAvailable===true);setLifetimeAvailable(data.lifetimeAvailable===true);}}).catch(()=>{}); return ()=>{active=false;};},[]);
  const [grade, setGrade] = useState(5);
  const [board,setBoard]=useState('cbse'),[state,setState]=useState('');
  const [subject, setSubject] = useState('All offered subjects');
  const subjects = grade <= 10
    ? ['Mathematics', grade === 5 ? 'Environmental Studies' : 'Science', 'English']
    : ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'];
  const lifetimeFee = tuitionLifetimeFee(grade);
  const message = `Hello NextClasses, I would like details of ${board === 'cbse' ? 'CBSE' : (state || 'my state') + ' State syllabus'} Class ${grade} ${subject} tuition. I understand the NCERT-based school plan is ₹${lifetimeFee} once for lifetime access, including class promotions. Please share availability and account details.`;
  return <section id="school-tuition" className="scroll-mt-32 bg-neutral-950 text-white py-12 border-b border-neutral-800">
    <div className="max-w-6xl mx-auto px-5">
      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        <div>
          <p className="text-orange-400 font-semibold">{translateUI("CBSE & State-board students · Classes 5–12")}</p>
          <h1 className="text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-tight mt-3">{translateUI("₹100 once.")}<br/><span className="text-orange-400">{translateUI("Learn through")}<br className="hidden xl:block"/> {translateUI("every class.")}</span></h1>
          <p className="text-neutral-300 mt-5 text-lg">{translateUI("Lifetime school tuition. All offered subjects. Move to your higher class when promoted, with no further tuition payment.")}</p>
          <a href="#tuition-selection" className="inline-flex mt-6 rounded-xl bg-orange-500 px-5 py-3 text-black font-bold hover:bg-orange-400">{translateUI("Choose your class & syllabus")}</a>
          <a href="tel:+918064262009" className="block mt-4 text-sm text-orange-300 hover:underline">{translateUI("Ask Tara: +91 80 6426 2009")}</a>
        </div>
        <div className="relative rounded-3xl border border-orange-400/30 overflow-hidden shadow-2xl shadow-orange-900/20">
          <img src="/school-tuition-hero-v1.webp" width="1200" height="800" fetchPriority="high" alt={translateUI("Illustration of school learners exploring maths and science together using notes and a laptop")} className="w-full h-auto object-cover"/>
          <p className="px-5 py-3 bg-neutral-900 text-sm text-neutral-200">{translateUI("Understand concepts · Practise with examples · Keep learning")}</p>
        </div>
      </div>
      <p id="tuition-selection" className="scroll-mt-36 text-sm text-neutral-300 mt-7">{translateUI("NCERT-based school support for CBSE and students from every Indian state and union territory. State-specific subjects, textbook chapters and exam patterns may differ. Entrance courses and yoga have separate fees. Daily AI limits apply. All tuition accounts, including existing accounts, need the ₹100 payment to activate this lifetime plan.")}</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        <label className="grid gap-2">{translateUI("School syllabus")}<select value={board} onChange={e=>{setBoard(e.target.value);setState('');setShowTrial(false);setShowLifetime(false);}} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3"><option value="cbse">{translateUI("CBSE / NCERT")}</option><option value="state-ncert">{translateUI("State syllabus — NCERT-based support")}</option></select></label>
        {board==='state-ncert'&&<label className="grid gap-2">{translateUI("State / Union territory")}<select value={state} onChange={e=>{setState(e.target.value);setShowTrial(false);setShowLifetime(false);}} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3"><option value="">{translateUI("Select your state")}</option>{INDIAN_STATES_AND_UTS.map(s=><option key={s} value={s}>{translateUI(s)}</option>)}</select></label>}
      </div>
      <div className="grid sm:grid-cols-3 gap-4 mt-6 items-end">
        <label className="grid gap-2">{translateUI("Student's class")}<select value={grade} onChange={event => { setShowTrial(false); setShowLifetime(false); setGrade(Number(event.target.value)); setSubject('All offered subjects'); }} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3">
            {[5,6,7,8,9,10,11,12].map(value => <option key={value} value={value}>{translateUI("Class")}{value}</option>)}
          </select>
        </label>
        <label className="grid gap-2">{translateUI("Subject")}<select value={subject} onChange={event => setSubject(event.target.value)} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3">
            <option value="All offered subjects">{translateUI("All offered subjects")}</option>
            {subjects.map(value => <option key={value} value={value}>{translateUI(value)}</option>)}
          </select>
        </label>
        <a href={`https://wa.me/918792134951?text=${encodeURIComponent(message)}`} className="text-center border border-neutral-600 text-orange-200 font-semibold p-3 rounded-xl">{translateUI("Enquire about tuition")}</a>
      </div>
      <div className="mt-5 rounded-xl border border-orange-500/40 bg-orange-500/10 p-4" aria-live="polite">
        <p className="text-2xl font-bold">₹{lifetimeFee}<span className="text-base font-normal"> {translateUI("once for lifetime school tuition")}</span></p>
        <p className="text-sm text-neutral-300 mt-2">{translateUI("All offered subjects included · Class promotion without another fee · Daily AI limits apply · No recurring charges")}</p>
      </div>
      {trialAvailable && <button type="button" disabled={board==='state-ncert'&&!state} onClick={()=>{setShowLifetime(false);setShowTrial(true);}} className="mt-5 bg-orange-500 text-black font-bold p-4 rounded-xl">{translateUI("New parent? Create your NextClasses account")}</button>}
      {lifetimeAvailable && <button type="button" onClick={()=>{setShowTrial(false);setShowLifetime(true);}} className="ml-3 mt-5 border border-orange-500 text-orange-300 font-bold p-4 rounded-xl">{translateUI("Existing account? Activate lifetime tuition — ₹100")}</button>}
      {lifetimeAvailable && showLifetime && <TuitionLifetimeCheckout grade={grade} initialEmail={activationEmail} onCreateAccount={trialAvailable&&!(board==='state-ncert'&&!state)?()=>{setShowLifetime(false);setShowTrial(true);}:undefined} onClose={()=>setShowLifetime(false)}/>}
      {trialAvailable && showTrial && (mobileAvailable?<MobileTuitionSignup grade={grade} board={board} state={state} onActivate={lifetimeAvailable?(identifier)=>{setActivationEmail(identifier);setShowTrial(false);setShowLifetime(true);}:undefined} onClose={()=>setShowTrial(false)}/>:<TuitionTrialForm grade={grade} board={board} state={state} onActivate={lifetimeAvailable?(email)=>{setActivationEmail(email);setShowTrial(false);setShowLifetime(true);}:undefined} onClose={()=>setShowTrial(false)}/>)}
      <p className="text-sm text-neutral-400 mt-4">{translateUI("Enquire about availability and trial access. No payment is taken from this enquiry, and there is no automatic charge.")}</p>
    </div>
  </section>;
}
