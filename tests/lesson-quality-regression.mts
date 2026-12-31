import assert from 'node:assert/strict';
import handler from '../api/daily-materials-cron.ts';
import materialHandler from '../api/daily-materials.ts';
import { validateLesson, reviewLesson, qualityMarker } from '../api/_lessonQuality.ts';
process.env.ADMIN_API_KEY='test-admin';process.env.OPENAI_API_KEY='test-ai';process.env.SUPABASE_URL='https://database.example';process.env.SUPABASE_SECRET_KEY='test-db';
const lesson={title:'Comparing rational-number journeys',focus:'Reason about signed movements and check equivalent expressions',lesson:Array.from({length:6},(_,i)=>`Distinct teaching objective ${i+1}. `+'A signed number records direction relative to a chosen reference. Explain the step using a number line, compare the two possible directions, and show how the opposite movement cancels an earlier movement. Check each intermediate value before applying the method independently. '.repeat(2)),practice:Array.from({length:5},(_,i)=>`Explain movement ${i+1} using a signed-number example.`),answers:Array.from({length:5},(_,i)=>`For movement ${i+1}, choose the reference first, show the direction and verify the resulting position by reversing the movement.`)};
(lesson as any).visuals=[{kind:'number_line',title:'Opposite sides of zero',caption:'The marked positions lie equally far from zero in opposite directions.',labels:['-1','+1'],values:[-2,2,-1,1]}];
assert.ok(validateLesson(lesson));
assert.ok(validateLesson({...lesson,lesson:[...lesson.lesson.slice(0,5),lesson.lesson[5]+' Use the number line as an aid. Nested sets such as {{1}, {2}} use balanced braces.']}));
assert.ok(validateLesson({...lesson,practice:[...lesson.practice.slice(0,4),'Explain the comparison and include specific examples.']}));
const reordered=JSON.parse(JSON.stringify(lesson),(_key,value)=>value && typeof value==='object' && !Array.isArray(value)?Object.fromEntries(Object.entries(value).reverse()):value);
assert.equal(qualityMarker(validateLesson(reordered)),qualityMarker(validateLesson(lesson)));
assert.notEqual(qualityMarker({...validateLesson(lesson),title:'A changed title'}),qualityMarker(validateLesson(lesson)));
for(const malformed of ['```json {"practice":[]}', 'Text \\"answers\\": []', 'Return valid JSON instead of teaching.', '}}}}']) {
 assert.throws(()=>validateLesson({...lesson,lesson:[...lesson.lesson.slice(0,5),lesson.lesson[5]+malformed]}));
}
assert.throws(()=>validateLesson({...lesson,lesson:Array(6).fill(lesson.lesson[0])}));
let courses=Array.from({length:8},(_,i)=>`course-cbse-class-${i+5}`),reviewPass=true,genCalls=0,reviewCalls=0,writes:any[]=[],claims=true,timeoutFirst=false,quota=false,current:any[]=[],existing:any[]=[],runs:any[]=[],publishPatch=0,reviewTampered=false,adjudicatePass=false;
globalThis.fetch=async(input:any,init:any={})=>{
 const url=String(input),body=init.body?JSON.parse(init.body):{};
 if(url.endsWith('/v1/responses')){
  assert.equal(body.store,false);
  if(body.text.format.name.startsWith('lesson_review')) {reviewCalls++;return new Response(JSON.stringify({output_text:JSON.stringify(reviewTampered?{pass:true,issues:['contradiction']}:{pass:reviewPass||(adjudicatePass&&body.text.format.name.includes('adjudication')),issues:(reviewPass||(adjudicatePass&&body.text.format.name.includes('adjudication')))?[]:['Incorrect worked step and below class level.']})}));}
  genCalls++;if(quota)return new Response(JSON.stringify({error:{code:'insufficient_quota',message:'secret-provider-detail'}}),{status:429});
  if(timeoutFirst&&genCalls===1)throw new DOMException('Timed out','TimeoutError');
  return new Response(JSON.stringify({output_text:JSON.stringify(lesson)}));
 }
 if(url.includes('/rpc/claim_lesson_generation'))return new Response(JSON.stringify(claims));
 if(url.includes('/lesson_generation_runs')){runs.push(body);return new Response('');}
 if(url.includes('/rpc/lesson_progression_count'))return new Response('0');
 if(url.includes('/rpc/eligible_lesson_courses'))return new Response(JSON.stringify(courses.map(course_id=>({course_id}))));
 if(url.includes('select=course_id,status,generated_by'))return new Response(JSON.stringify(existing));
 if(url.includes('select=title'))return new Response('[]');
 if(url.includes('select=id,status'))return new Response(JSON.stringify(current));
 if(url.includes('/daily_materials?')&&init.method==='POST'){writes.push(body);return new Response(JSON.stringify([{id:'created-id'}]));}
 if(url.includes('/daily_materials?')&&init.method==='PATCH'){publishPatch++;return new Response(JSON.stringify([{id:'draft-id'}]));}
 if(url.includes('/daily_materials?id='))return new Response(JSON.stringify([{id:'draft-id',...lesson,course_id:'course-cbse-class-7',status:'draft',generated_by:'legacy',reviewed_at:null}]));
 throw new Error(`Unexpected request ${url}`);
};
async function request(body:any={}){let code=0,data:any;await handler({method:'POST',headers:{'x-admin-key':'test-admin'},body},{status(c:number){code=c;return this;},json(d:any){data=d;return this;}});return{code,data};}
let result=await request();assert.equal(result.code,200);assert.equal(writes.length,8);assert.equal(genCalls,8);assert.equal(reviewCalls,8);assert.equal(result.data.remaining,0);assert.ok(writes.every(row=>row.status==='draft'&&row.generated_by===qualityMarker(validateLesson(lesson))));
courses=['course-cbse-class-7'];writes=[];genCalls=0;reviewCalls=0;timeoutFirst=true;
result=await request();assert.equal(result.code,200);assert.equal(genCalls,2);assert.equal(writes.length,1);timeoutFirst=false;
writes=[];genCalls=0;reviewPass=false;existing=[{course_id:'course-cbse-class-7',status:'draft',generated_by:'legacy'}];
result=await request();assert.equal(result.code,503);assert.equal(genCalls,2);assert.equal(writes.length,0);assert.equal(result.data.failureDetails[0].code,'lesson_quality');assert.equal(result.data.courseStatus[0].status,'failed');assert.ok(runs.some(run=>run.status==='failed'&&run.error_code==='lesson_quality'));
adjudicatePass=true;writes=[];result=await request();assert.equal(result.code,200);assert.equal(writes.length,1);adjudicatePass=false;reviewPass=true;existing=[];claims=false;genCalls=0;result=await request();assert.equal(genCalls,0);assert.equal(result.data.courseStatus[0].status,'in_progress');claims=true;
quota=true;result=await request();assert.equal(genCalls,1);assert.equal(result.data.failureDetails[0].code,'ai_credits');assert.ok(!JSON.stringify(result).includes('secret-provider-detail'));quota=false;
existing=[{course_id:'course-cbse-class-7',status:'published'}];genCalls=0;result=await request({courseId:'course-cbse-class-7',improveDraft:true});assert.equal(genCalls,0);existing=[];
reviewTampered=true;await assert.rejects(()=>reviewLesson(lesson,{id:'course-cbse-class-7',title:'Class7'}));reviewTampered=false;
// Publication path must reject factual-review failures without changing rows or sending email.
reviewPass=false;let code=0;await materialHandler({method:'PATCH',headers:{'x-admin-key':'test-admin'},body:{id:'draft-id',status:'published'}},{setHeader(){},status(c:number){code=c;return this;},json(){}});assert.equal(code,422);assert.equal(publishPatch,0);
reviewPass=true;await materialHandler({method:'PATCH',headers:{'x-admin-key':'test-admin'},body:{id:'draft-id',status:'approved'}},{setHeader(){},status(c:number){code=c;return this;},json(){}});assert.equal(code,200);assert.equal(publishPatch,1);
console.log('PASS: all eight enrolled classes processed; timeout retry; fail-closed independent review; lease protection; billing fail-fast; protected publication; tampered review rejected.');
