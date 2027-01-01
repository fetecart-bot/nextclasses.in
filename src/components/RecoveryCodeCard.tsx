import {useLanguage} from '../context/LanguageContext';
export default function RecoveryCodeCard({mobile,code}:{mobile:string;code:string}){
 const {t}=useLanguage();
 function save(){const url=URL.createObjectURL(new Blob([`NextClasses private recovery code\nMobile login: ${mobile}\nRecovery code: ${code}\nKeep this private. Anyone with it can reset your password.\nhttps://www.nextclasses.in/student-app\n`],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='NextClasses-private-recovery-code.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <aside className="mt-4 rounded-xl border border-cyan-500 p-4 bg-cyan-950/30"><h4 className="font-bold">{t('Save your private recovery code')}</h4><p className="text-sm mt-2">{t('You will need this code if you forget your password and have not added email. Keep it private; never send it to Tara or support. It is shown only now.')}</p><code className="block my-3 break-all select-all text-lg text-cyan-200">{code}</code><button type="button" onClick={save} className="rounded-lg border border-cyan-500 p-3">{t('Download my recovery code')}</button></aside>;
}
