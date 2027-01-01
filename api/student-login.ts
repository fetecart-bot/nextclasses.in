import mobileTuition from './_mobileTuition.js';
import {loginIdentifier} from './_mobileIdentity.js';
import passwordReset from './_passwordReset.js';
import tuitionPromotion from './_tuitionPromotion.js';
import crypto from 'node:crypto';
import tuitionTrial from './_tuitionTrial.js';
import { tuitionAccessRequired } from './_trialPolicy.js';
import { credentialsFor, recentCapturedPayments, paymentWithOrderNotes } from './_razorpay.js';
import { passwordHash, supabaseRequest, saveStudentAndEnrollment } from './_supabase.js';

export default async function handler(req: any, res: any) {
  if(req.method==='POST' && ['create-mobile-account','recover-mobile-account','request-contact-email','confirm-contact-email'].includes(req.body?.action))return mobileTuition(req,res);
  if(req.method==='POST' && req.body?.action==='promote-tuition-class')return tuitionPromotion(req,res);
  if (req.method === 'GET' && req.query?.admin === 'students') {
    res.setHeader('Cache-Control', 'private, no-store');
    const supplied = Buffer.from(String(req.headers['x-admin-key'] || ''));
    const expected = Buffer.from(String(process.env.ADMIN_API_KEY || ''));
    if (!expected.length || supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return res.status(401).json({error: 'Admin access required'});
    try {
      const students: any[] = [];
      for (let offset = 0; ; offset += 500) {
        const page = await supabaseRequest(`students?select=id,name,email,phone,username,active,account_kind,access_expires_at,tuition_board,tuition_state,created_at,enrollments(course_id,course_title)&order=created_at.desc,id.asc&limit=500&offset=${offset}`);
        students.push(...(page || []).map((student:any)=>({...student,email:student.email || ''})));
        if (!page || page.length < 500) break;
      }
      return res.status(200).json({students});
    } catch { return res.status(503).json({error: 'Unable to load online student accounts. Please refresh shortly.'}); }
  }
  if (req.method === 'POST' && ['request-password-reset','reset-password'].includes(req.body?.action)) return passwordReset(req,res);
  if (req.method === 'GET' || ['request-code','verify-code'].includes(req.body?.action)) return tuitionTrial(req,res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const identifier = loginIdentifier(req.body?.identifier);
  const password = String(req.body?.password || '').trim();
  const requestedCourseId = String(req.body?.courseId || '').trim();
  if (!identifier || !password) return res.status(400).json({ error: 'Credentials required' });
  try {
    // Supabase is authoritative after an administrator corrects a course.
    try {
      const encoded = encodeURIComponent(identifier);
      // Generated usernames contain mixed case. Match case-insensitively while
      // escaping LIKE wildcards so underscores remain literal characters.
      const usernamePattern = encodeURIComponent(identifier.replace(/([\\%_*])/g, '\\$1'));
      const students = await supabaseRequest(`students?or=(username.ilike.${usernamePattern},email.eq.${encoded})&limit=1`);
      const student = students?.[0];
      if (student && (!student.active || student.password_hash !== passwordHash(password))) {
        return res.status(401).json({ error: 'Invalid Username/Email or Password.' });
      }
      if (student) {
        let enrollments = await supabaseRequest(`enrollments?student_id=eq.${encodeURIComponent(student.id)}&select=course_id,course_title&order=created_at.desc`);
        if(!enrollments?.length)return res.status(403).json({error:'No course is assigned to this account. Contact support before paying.'});
        enrollments=(enrollments||[]).filter((item:any)=>!tuitionAccessRequired(student,item.course_id));
        if(!enrollments.length)return res.status(403).json({error:'Activate ₹100 one-time lifetime school tuition on the homepage using your existing account. Do not create a duplicate account.'});
        if (requestedCourseId) {
          const requestedIndex = enrollments.findIndex((item: any) => item.course_id === requestedCourseId);
          if (requestedIndex > 0) enrollments.unshift(enrollments.splice(requestedIndex, 1)[0]);
        }
        const enrolledCourseIds = (enrollments || []).map((item: any) => item.course_id).filter(Boolean);
        if (enrolledCourseIds.length) {
          return res.status(200).json({ account: {
            id: student.id, name: student.name, email: student.email || '', mobileLogin: Boolean(student.mobile_login),
            tuitionLifetime: student.account_kind === 'tuition_lifetime',
            tuitionBoard: student.tuition_board || 'cbse', tuitionState: student.tuition_state || '',
            phone: student.phone || '', username: student.username,
            courseId: enrolledCourseIds[0],
            courseTitle: enrollments[0]?.course_title || 'Nextclasses course',
            enrolledCourseIds,
            registeredAt: String(student.created_at || new Date().toISOString()).slice(0, 10),
            paymentReference: student.payment_id,
            ...(student.account_kind === 'trial' ? { trialExpiresAt: student.access_expires_at } : {}),
          } });
        }
      }
    } catch (error) {
      console.error('Supabase student login lookup failed', error);
      return res.status(503).json({ error: 'Course login is temporarily unavailable. Please try again shortly.' });
    }

    // Compatibility fallback for captured payments that have not synced yet.
    const payments = await recentCapturedPayments();
    for (const payment of payments) {
      const verifiedPayment = await paymentWithOrderNotes(payment);
      if (['tuition-month-v1','tuition-lifetime-v1','yoga-month-v1'].includes(verifiedPayment.notes?.checkoutVersion)) continue;
      const account = credentialsFor(verifiedPayment);
      const phone = account.phone.replace(/[^0-9]/g, '');
      const identifierPhone = identifier.replace(/[^0-9]/g, '');
      if ((account.username.toLowerCase() === identifier || account.email === identifier || (identifierPhone.length >= 10 && phone.length >= 10 && phone.endsWith(identifierPhone))) && account.password === password) {
        if (account.courseId === 'course-unassigned') return res.status(409).json({ error: 'Your payment is verified, but the course assignment needs support review.' });
        await saveStudentAndEnrollment(account, verifiedPayment, { preserveExisting: true });
        return res.status(200).json({ account });
      }
    }
    return res.status(401).json({ error: 'Invalid Username/Email or Password.' });
  } catch (error: any) {
    return res.status(503).json({ error: error.message || 'Login service unavailable' });
  }
}
