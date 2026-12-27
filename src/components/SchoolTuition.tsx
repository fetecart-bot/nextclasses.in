import TuitionLifetimeCheckout from './TuitionLifetimeCheckout';
import TuitionTrialForm from './TuitionTrialForm';
import { useState, useEffect } from 'react';
import { INDIAN_STATES_AND_UTS } from '../data/schoolBoards';
import { tuitionLifetimeFee } from '../data/tuitionPricing';

export default function SchoolTuition() {
  const [lifetimeAvailable,setLifetimeAvailable] = useState(false);
  const [showLifetime,setShowLifetime] = useState(false);
  const [activationEmail,setActivationEmail]=useState('');
  const [trialAvailable,setTrialAvailable] = useState(false);
  const [showTrial,setShowTrial] = useState(false);
  useEffect(()=>{let active=true; fetch('/api/student-login').then(r=>r.json()).then(data=>{if(active){setTrialAvailable(data.available===true);setLifetimeAvailable(data.lifetimeAvailable===true);}}).catch(()=>{}); return ()=>{active=false;};},[]);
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
          <p className="text-orange-400 font-semibold">CBSE & State-board students · Classes 5–12</p>
          <h1 className="text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-tight mt-3">₹100 once.<br/><span className="text-orange-400">Learn through<br className="hidden xl:block"/> every class.</span></h1>
          <p className="text-neutral-300 mt-5 text-lg">Lifetime school tuition. All offered subjects. Move to your higher class when promoted, with no further tuition payment.</p>
          <a href="#tuition-selection" className="inline-flex mt-6 rounded-xl bg-orange-500 px-5 py-3 text-black font-bold hover:bg-orange-400">Choose your class & syllabus</a>
          <a href="tel:+918064262009" className="block mt-4 text-sm text-orange-300 hover:underline">Ask Tara: +91 80 6426 2009</a>
        </div>
        <div className="relative rounded-3xl border border-orange-400/30 overflow-hidden shadow-2xl shadow-orange-900/20">
          <img src="/school-tuition-hero-v1.webp" width="1200" height="800" fetchPriority="high" alt="Illustration of school learners exploring maths and science together using notes and a laptop" className="w-full h-auto object-cover"/>
          <p className="px-5 py-3 bg-neutral-900 text-sm text-neutral-200">Understand concepts · Practise with examples · Keep learning</p>
        </div>
      </div>
      <p id="tuition-selection" className="scroll-mt-36 text-sm text-neutral-300 mt-7">NCERT-based school support for CBSE and students from every Indian state and union territory. State-specific subjects, textbook chapters and exam patterns may differ. Entrance courses and yoga have separate fees. Daily AI limits apply. All tuition accounts, including existing accounts, need the ₹100 payment to activate this lifetime plan.</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        <label className="grid gap-2">School syllabus<select value={board} onChange={e=>{setBoard(e.target.value);setState('');setShowTrial(false);setShowLifetime(false);}} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3"><option value="cbse">CBSE / NCERT</option><option value="state-ncert">State syllabus — NCERT-based support</option></select></label>
        {board==='state-ncert'&&<label className="grid gap-2">State / Union territory<select value={state} onChange={e=>{setState(e.target.value);setShowTrial(false);setShowLifetime(false);}} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3"><option value="">Select your state</option>{INDIAN_STATES_AND_UTS.map(s=><option key={s}>{s}</option>)}</select></label>}
      </div>
      <div className="grid sm:grid-cols-3 gap-4 mt-6 items-end">
        <label className="grid gap-2">Student's class
          <select value={grade} onChange={event => { setShowTrial(false); setShowLifetime(false); setGrade(Number(event.target.value)); setSubject('All offered subjects'); }} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3">
            {[5,6,7,8,9,10,11,12].map(value => <option key={value} value={value}>Class {value}</option>)}
          </select>
        </label>
        <label className="grid gap-2">Subject
          <select value={subject} onChange={event => setSubject(event.target.value)} className="bg-neutral-900 border border-neutral-600 rounded-xl p-3">
            <option>All offered subjects</option>
            {subjects.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <a href={`https://wa.me/918792134951?text=${encodeURIComponent(message)}`} className="text-center bg-orange-500 text-black font-bold p-3 rounded-xl">Enquire about tuition</a>
      </div>
      <div className="mt-5 rounded-xl border border-orange-500/40 bg-orange-500/10 p-4" aria-live="polite">
        <p className="text-2xl font-bold">₹{lifetimeFee}<span className="text-base font-normal"> once for lifetime school tuition</span></p>
        <p className="text-sm text-neutral-300 mt-2">All offered subjects included · Class promotion without another fee · Daily AI limits apply · No recurring charges</p>
      </div>
      {trialAvailable && <button type="button" disabled={board==='state-ncert'&&!state} onClick={()=>{setShowLifetime(false);setShowTrial(true);}} className="mt-5 bg-orange-500 text-black font-bold p-4 rounded-xl">New parent? Create your NextClasses account</button>}
      {lifetimeAvailable && <button type="button" onClick={()=>{setShowTrial(false);setShowLifetime(true);}} className="ml-3 mt-5 border border-orange-500 text-orange-300 font-bold p-4 rounded-xl">Existing account? Activate lifetime tuition — ₹100</button>}
      {lifetimeAvailable && showLifetime && <TuitionLifetimeCheckout grade={grade} initialEmail={activationEmail} onCreateAccount={trialAvailable&&!(board==='state-ncert'&&!state)?()=>{setShowLifetime(false);setShowTrial(true);}:undefined} onClose={()=>setShowLifetime(false)}/>}
      {trialAvailable && showTrial && <TuitionTrialForm grade={grade} board={board} state={state} onActivate={lifetimeAvailable?(email)=>{setActivationEmail(email);setShowTrial(false);setShowLifetime(true);}:undefined} onClose={()=>setShowTrial(false)}/>}
      <p className="text-sm text-neutral-400 mt-4">Enquire about availability and trial access. No payment is taken from this enquiry, and there is no automatic charge.</p>
    </div>
  </section>;
}
