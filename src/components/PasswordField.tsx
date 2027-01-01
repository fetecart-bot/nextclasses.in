import { useLanguage } from '../context/LanguageContext';
import {useId, useState} from 'react';
import {Eye, EyeOff} from 'lucide-react';
export default function PasswordField({label,value,onChange,autoComplete='new-password',minLength,disabled=false}:{label:string;value:string;onChange:(value:string)=>void;autoComplete?:string;minLength?:number;disabled?:boolean}) {
 const { t: translateUI } = useLanguage();

 const id=useId();const [visible,setVisible]=useState(false);
 return <div><label htmlFor={id} className="block">{translateUI(label)}</label><div className="relative mt-2"><input disabled={disabled} id={id} type={visible?'text':'password'} autoComplete={autoComplete} required minLength={minLength} maxLength={128} value={value} onChange={e=>onChange(e.target.value)} className="block w-full p-3 pr-12 rounded-xl bg-neutral-950 border border-neutral-600"/><button disabled={disabled} type="button" aria-label={translateUI(visible?'Hide password':'Show password')} aria-controls={id} aria-pressed={visible} onClick={()=>setVisible(v=>!v)} className="absolute right-1 top-1/2 -translate-y-1/2 p-3 text-neutral-300 hover:text-white">{visible?<EyeOff className="w-5 h-5"/>:<Eye className="w-5 h-5"/>}</button></div><button disabled={disabled} type="button" onClick={()=>setVisible(v=>!v)} className="mt-1 text-sm underline text-cyan-200">{translateUI(visible?'Hide password':'Show password')}</button></div>;
}
