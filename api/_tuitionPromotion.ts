import {loginIdentifier} from './_mobileIdentity.js';
import { passwordHash, supabaseRequest } from './_supabase.js';
export default async function tuitionPromotion(req:any,res:any) {
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 const identifier=loginIdentifier(req.body?.identifier),password=String(req.body?.password || '');
 const grade=Number(req.body?.grade);
 if(!identifier || !password || !Number.isInteger(grade) || grade<5 || grade>12 || req.body?.promotionConfirmed!==true)return res.status(400).json({error:'Sign in, choose your higher class and confirm you have been promoted.'});
 try {
  const pattern=encodeURIComponent(identifier.replace(/([\\%_*])/g,'\\$1'));
  const rows=await supabaseRequest(`students?or=(username.ilike.${pattern},email.eq.${encodeURIComponent(identifier)})&active=eq.true&limit=1`);
  const student=rows?.[0];
  if(!student || student.password_hash!==passwordHash(password))return res.status(401).json({error:'Please sign in again.'});
  if(student.account_kind!=='tuition_lifetime')return res.status(403).json({error:'Class promotion requires the ₹100 lifetime school tuition payment.'});
  const access=await supabaseRequest('rpc/promote_tuition_class',{method:'POST',body:JSON.stringify({p_student_id:student.id,p_grade:grade})});
  return res.status(200).json({access,message:'Class updated. Your lifetime school tuition continues without another payment.'});
 }catch{return res.status(409).json({error:'Your class could not be changed. Choose a higher supported class, refresh your account or contact support.'});}
}
