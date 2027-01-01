import {loginIdentifier} from './_mobileIdentity.js';
import { tuitionAccessRequired } from './_trialPolicy.js';
import { passwordHash, supabaseRequest } from './_supabase.js';

export async function requireStudentCourse(req: any, res: any, kind: 'question' | 'speech' | 'transcription' = 'question') {
  const identifier = loginIdentifier(req.body?.identifier).slice(0, 200);
  const password = String(req.body?.password || '');
  const courseId = String(req.body?.courseId || '').trim().slice(0, 200);
  if (courseId === 'course-international-yoga') { res.status(403).json({error:'Yoga is instructor-led. Open your yoga portal for classes and materials.'}); return null; }
  if (!identifier || !password || !courseId) { res.status(401).json({ error: 'Please sign in to use your course mentor.' }); return null; }
  try {
    const encoded = encodeURIComponent(identifier);
    const pattern = encodeURIComponent(identifier.replace(/([\\%_*])/g, '\\$1'));
    const students = await supabaseRequest(`students?or=(username.ilike.${pattern},email.eq.${encoded})&limit=1`);
    const student = students?.[0];
    if (!student?.active || student.password_hash !== passwordHash(password)) { res.status(401).json({ error: 'Please sign in again.' }); return null; }
    if (tuitionAccessRequired(student,courseId)) { res.status(403).json({ error: 'Activate ₹100 one-time lifetime school tuition using your existing account on the homepage.' }); return null; }
    const rows = await supabaseRequest(`enrollments?student_id=eq.${encodeURIComponent(student.id)}&course_id=eq.${encodeURIComponent(courseId)}&select=course_id,course_title&limit=1`);
    if (!rows?.[0]) { res.status(403).json({ error: 'This course is not assigned to your account.' }); return null; }
    if (/^course-cbse-class-(?:[5-9]|1[0-2])$/.test(courseId) && ['trial','monthly','tuition_lifetime'].includes(student.account_kind)) {
      const allowed = await supabaseRequest('rpc/consume_trial_usage', { method: 'POST', body: JSON.stringify({ p_student_id: student.id, p_kind: kind }) });
      if (allowed !== true) { res.status(429).json({ error: 'Your daily mentor allowance is used. Please return tomorrow; lessons and practice remain available during your access period.' }); return null; }
    }
    return { studentId: student.id, courseId: rows[0].course_id, courseTitle: rows[0].course_title };
  } catch { res.status(503).json({ error: 'Course access could not be verified. Please try again shortly.' }); return null; }
}
