import assert from 'node:assert/strict';
import handler, { validateLesson } from '../api/daily-materials-cron.ts';
process.env.ADMIN_API_KEY='test-admin';process.env.OPENAI_API_KEY='test-ai';process.env.SUPABASE_URL='https://database.example';process.env.SUPABASE_SECRET_KEY='test-db';
let aiCalls=0,writes=0,published=false,invalid=false,complete=false,existingDraft=false,aiError=false,dbError=false,incomplete=false,tuition=false;
const lesson={title:'Articulation: finish your words',focus:'Clear articulation and intentional pauses',lesson:Array.from({length:6},(_,i)=>`Section ${i+1}: ` + ('Teach the specific technique, give an actual worked speech example, and explain why each change makes the spoken message easier to understand. '.repeat(4))),practice:['Record a sixty-second speech and listen for unclear endings.','Repeat the same speech with two deliberate pauses.','Ask a listener to repeat the single main point you intended.'],answers:['The listener should identify your main point without a prompt.','Finish final consonants clearly without exaggerated pronunciation.','Pauses should separate ideas, rather than interrupt every word.']};
(lesson as any).visuals=[{kind:'flow',title:'A clear spoken message',caption:'State one idea, then pause so the listener can follow the message.',labels:['State one idea','Pause briefly'],values:[]}];
lesson.practice.push('Record your revised opening and compare it with your first recording.','Explain which two words deserve emphasis and why.');lesson.answers.push('A clearer opening states one idea and uses a pause before the key words.','Emphasize meaningful nouns and verbs while keeping connecting words lighter.');
let currentState='',patchWrites=0;
globalThis.fetch=async(input:any,init:any={})=>{
 const url=String(input);
 if(url.endsWith('/v1/responses')){const body=JSON.parse(init.body);if(body.text.format.name.startsWith('lesson_review'))return new Response(JSON.stringify({output_text:JSON.stringify({pass:true,issues:[]})}));aiCalls++;assert.equal(body.store,false);assert.equal(body.text.format.type,'json_schema');assert.equal(body.text.format.strict,true);if(aiError)return new Response(JSON.stringify({error:{code:'insufficient_quota',message:'private provider detail'}}),{status:429});if(incomplete)return new Response(JSON.stringify({status:'incomplete',output_text:JSON.stringify(lesson)}));assert.ok(body.input.includes(tuition?'Ongoing NCERT-based school tuition':'Public Speaking'));if(tuition&&complete)assert.ok(body.input.includes('study day 251'));assert.ok(body.text.format.schema.properties.lesson.items.minLength>=234);return new Response(JSON.stringify({output_text:JSON.stringify(invalid?{...lesson,lesson:['Review notes.']}:lesson)}));}
 if(url.includes('/rpc/claim_lesson_generation'))return new Response('true');
 if(url.includes('/lesson_generation_runs'))return new Response('');
 if(dbError)return new Response(JSON.stringify({code:'42501',message:'private database detail'}),{status:403});
 if(url.includes('/rpc/lesson_progression_count'))return new Response(JSON.stringify(complete?250:0));
 if(url.includes('/rpc/eligible_lesson_courses'))return new Response(JSON.stringify([{course_id:tuition?'course-cbse-class-8':'course-public-speaking-articulation',students:{active:true,account_kind:'tuition_lifetime'}}]));
 if(url.includes('select=course_id,status,generated_by'))return new Response(JSON.stringify(published?[{course_id:'course-public-speaking-articulation',status:'published'}]:existingDraft?[{course_id:'course-public-speaking-articulation',status:'draft',generated_by:'OpenAI course lesson generator | quality-v3:existing'}]:[]));
 if(url.includes('select=title'))return new Response(JSON.stringify(complete?Array.from({length:30},(_,i)=>({title:`Lesson ${i}`,status:'published'})):[{title:'Yesterday’s lesson'}]));
 if(url.includes('select=id,status'))return new Response(JSON.stringify(currentState?[{id:'draft-id',status:currentState}]:[]));
 if(init.method==='POST'||init.method==='PATCH'){writes++;assert.equal(JSON.parse(init.body).status,'draft');if(init.method==='PATCH'){patchWrites++;assert.ok(url.includes('status=eq.draft'));return new Response(JSON.stringify([{id:'draft-id'}]));}return new Response(JSON.stringify([{id:'created-id'}]));}
 throw new Error(`Unexpected request: ${url}`);
};
async function request(key?:string,body:any={}){let code=0,data:any;const res:any={status(c:number){code=c;return this},json(d:any){data=d;return this}};await handler({method:'POST',body,headers:{'x-admin-key':key}},res);return{code,data};}
assert.equal((await request()).code,401);assert.equal(aiCalls,0);
assert.equal((await request('test-admin')).data.drafts,1);assert.equal(writes,1);
published=true;assert.equal((await request('test-admin')).data.drafts,0);assert.equal(aiCalls,1);assert.equal(writes,1);
published=false;existingDraft=true;assert.equal((await request('test-admin')).data.drafts,0);assert.equal(aiCalls,1);assert.equal(writes,1);existingDraft=false;
complete=true;assert.equal((await request('test-admin')).data.drafts,0);assert.equal(aiCalls,1);
complete=false;invalid=true;assert.equal((await request('test-admin')).code,503);assert.equal(writes,1);
invalid=false;aiError=true;
let result=await request('test-admin');assert.equal(result.code,503);assert.equal(result.data.failureDetails[0].code,'ai_credits');assert.ok(!JSON.stringify(result.data).includes('private provider detail'));assert.equal(writes,1);
aiError=false;incomplete=true;result=await request('test-admin');assert.equal(result.data.failureDetails[0].code,'ai_incomplete');assert.equal(writes,1);
incomplete=false;dbError=true;result=await request('test-admin');assert.equal(result.data.code,'database_42501');assert.ok(!JSON.stringify(result.data).includes('private database detail'));assert.equal(writes,1);
dbError=false;tuition=true;complete=true;result=await request('test-admin');assert.equal(result.code,200);assert.equal(result.data.drafts,1);assert.equal(writes,2);
tuition=false;complete=false;existingDraft=true;currentState='draft';result=await request('test-admin',{courseId:'course-public-speaking-articulation',improveDraft:true});assert.equal(result.data.drafts,1);assert.equal(patchWrites,1);
// A publication while generation is running is never overwritten.
currentState='published';result=await request('test-admin',{courseId:'course-public-speaking-articulation',improveDraft:true});assert.equal(result.data.drafts,0);assert.equal(patchWrites,1);
existingDraft=false;published=true;const callsBefore=aiCalls;result=await request('test-admin',{courseId:'course-public-speaking-articulation',improveDraft:true});assert.equal(aiCalls,callsBefore);assert.equal(patchWrites,1);
assert.throws(()=>validateLesson({...lesson,lesson:Array(6).fill('Too short for meaningful study.')}));
assert.throws(()=>validateLesson({...lesson,answers:lesson.answers.slice(1)}));
assert.throws(()=>validateLesson({title:'Generic',focus:'Study',lesson:['Review your notes']}));
console.log('PASS: generation requires admin/scheduler authorization, only enrolled courses generated, teacher review retained, published material preserved, incomplete generation never saved');
