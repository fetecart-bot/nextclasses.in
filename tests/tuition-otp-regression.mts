import assert from 'node:assert/strict';
import handler,{tuitionVerificationEmail} from '../api/_tuitionTrial.ts';
import {hindiMessage} from '../src/utils/hindiMessages.ts';

Object.assign(process.env,{NEXTCLASSES_TRIAL_ENABLED:'true',CREDENTIAL_SECRET:'test-only-not-production',RESEND_API_KEY:'test-only',SUPABASE_URL:'https://database.example.invalid',SUPABASE_SECRET_KEY:'test-only'});
const originalFetch=globalThis.fetch;
async function scenario({accepted=true,budget=true,providerStatus=200}:{accepted?:boolean;budget?:boolean;providerStatus?:number}={}) {
 const calls:{url:string,body:any,headers:any}[]=[];
 globalThis.fetch=(async(url:any,init:any={})=>{
  const u=String(url),body=JSON.parse(String(init.body||'{}'));calls.push({url:u,body,headers:init.headers});
  if(u.includes('request_school_tuition_trial'))return Response.json(accepted);
  if(u.includes('reserve_trial_email_slot'))return Response.json(budget);
  if(u.includes('api.resend.com'))return Response.json(providerStatus===200?{id:'email_test_success'}:{name:'test_provider_rejection'},{status:providerStatus});
  if(u.includes('delivery_logs'))return new Response(null,{status:201});
  throw new Error('Unexpected external request');
 }) as typeof fetch;
 let status=0,payload:any;
 const res:any={setHeader(){},status(n:number){status=n;return this},json(p:any){payload=p;return this}};
 await handler({method:'POST',body:{action:'request-code',email:'parent@example.invalid',grade:6,board:'state-ncert',state:'Bihar',parentConfirmed:true,language:'hi'}},res);
 return {status,payload,calls};
}
try {
 const sent=await scenario();assert.equal(sent.status,200);assert.equal(sent.payload.codeStatus,'sent');
 const mail=sent.calls.find(c=>c.url.includes('api.resend.com'))!;
 assert.deepEqual(mail.body.to,['parent@example.invalid']);assert.equal(mail.body.from,'NextClasses <support@nextclasses.in>');
 assert.match(mail.body.subject,/कोड/);assert.match(mail.body.html,/font-size:36px/);assert.doesNotMatch(mail.body.text,/₹100|lifetime|30-day/);
 const audit=sent.calls.find(c=>c.url.includes('delivery_logs'))!;assert.equal(audit.body.provider_reference,'email_test_success');assert.ok(!JSON.stringify(audit.body).includes('parent@'));
 const suppressed=await scenario({accepted:false});assert.equal(suppressed.status,200);assert.equal(suppressed.payload.codeStatus,'not_sent');assert.ok(!suppressed.calls.some(c=>c.url.includes('api.resend.com')||c.url.includes('reserve_trial_email_slot')));
 const quota=await scenario({budget:false});assert.equal(quota.status,503);assert.ok(!quota.calls.some(c=>c.url.includes('api.resend.com')));
 const rejected=await scenario({providerStatus:403});assert.equal(rejected.status,503);assert.ok(!rejected.calls.some(c=>c.url.includes('delivery_logs')));
 assert.match(tuitionVerificationEmail('123456',5).text,/10 minutes/);assert.throws(()=>tuitionVerificationEmail('<bad>',5));
 assert.match(hindiMessage(suppressed.payload.message)!,/नया कोड नहीं/);
 assert.match(hindiMessage('Pay ₹100 once for lifetime tuition')!,/₹100/);
 console.log('PASS: truthful OTP send status, cooldown suppression without send claims, provider failure and budget protection, private audit reference, Hindi transactional email and unchanged price. No real email or payment.');
} finally {globalThis.fetch=originalFetch;}
