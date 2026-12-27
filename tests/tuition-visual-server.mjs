// Local visual fixture only. No credentials, live payment, email, AI or production API calls.
import {createServer} from 'vite';
const testAccount={id:'11111111-1111-4111-8111-111111111111',name:'Preview learner',email:'preview@example.invalid',username:'preview_learner',phone:'',courseId:'course-cbse-class-8',courseTitle:'NCERT-based Class 8 Tuition',enrolledCourseIds:['course-cbse-class-8'],registeredAt:'2026-12-27',tuitionLifetime:true,tuitionBoard:'state-ncert',tuitionState:'Kerala'};
const plugin={name:'local-tuition-visual-fixtures',configureServer(server){server.middlewares.use(async(req,res,next)=>{
 if(!req.url?.startsWith('/api/'))return next();
 res.setHeader('Content-Type','application/json');
 const chunks=[];for await(const c of req)chunks.push(c);const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):{};
 if(req.url==='/api/student-login'){
  if(req.method==='GET')return res.end(JSON.stringify({available:true,lifetimeAvailable:true}));
  if(body.action==='request-code')return res.end(JSON.stringify({message:'PREVIEW ONLY — no email sent.'}));
  if(body.action==='promote-tuition-class'){
   const g=Number(body.grade);if(!body.promotionConfirmed||g<=Number(testAccount.courseId.split('-').at(-1))||g>12){res.statusCode=400;return res.end(JSON.stringify({error:'Choose a higher class.'}));}
   testAccount.courseId=`course-cbse-class-${g}`;testAccount.courseTitle=`NCERT-based Class ${g} Tuition`;testAccount.enrolledCourseIds=[testAccount.courseId];return res.end(JSON.stringify({access:{courseId:testAccount.courseId}}));
  }
  if(['preview@example.invalid','preview_learner'].includes(body.identifier)&&body.password==='preview-only-password')return res.end(JSON.stringify({account:testAccount}));
  res.statusCode=401;return res.end(JSON.stringify({error:'Preview credentials only.'}));
 }
 if(req.url.startsWith('/api/daily-materials'))return res.end(JSON.stringify({materials:[],progress:[]}));
 if(req.url.startsWith('/api/reviews'))return res.end(JSON.stringify({reviews:[]}));
 res.statusCode=503;return res.end(JSON.stringify({error:'Live services disabled in visual preview. No messages or charges can be made.'}));
});}};
const server=await createServer({server:{host:'127.0.0.1',port:5177,strictPort:true},plugins:[plugin]});await server.listen();console.log('Local tuition visual fixtures: http://127.0.0.1:5177 — no live services.');
