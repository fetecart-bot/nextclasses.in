import {loginIdentifier} from './_mobileIdentity.js';
import { validateLesson, reviewLesson, qualityMarker, GenerationError } from './_lessonQuality.js';
import { COURSES_DATA } from '../src/data.js';
export const config = { maxDuration: 300 };

import { EMAIL_FROM, SUPPORT_EMAIL } from '../src/emailIdentity.js';
import { isCourseOpenForEnrollment } from '../src/cataloguePolicy.js';
import { tuitionAccessRequired } from './_trialPolicy.js';
import crypto from 'node:crypto';
import { passwordHash, supabaseRequest } from './_supabase.js';

function adminAuthorized(req: any) {
  const supplied = Buffer.from(String(req.headers['x-admin-key'] || ''));
  const expected = Buffer.from(String(process.env.ADMIN_API_KEY || ''));
  return expected.length > 0 && supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

async function notifyPublishedMaterial(material: any) {
  if (!process.env.RESEND_API_KEY) return;
  const enrollments = await supabaseRequest(`enrollments?course_id=eq.${encodeURIComponent(material.course_id)}&select=student_id`);
  const ids = [...new Set((enrollments || []).map((item: any) => item.student_id).filter(Boolean))];
  if (!ids.length) return;
  const students = await supabaseRequest(`students?id=in.(${ids.map((id) => encodeURIComponent(String(id))).join(',')})&active=eq.true&select=id,name,email,account_kind,access_expires_at`);
  const recipients = (students || []).filter((student: any) => student.email && !tuitionAccessRequired(student,material.course_id)).slice(0, 100);
  await Promise.allSettled(recipients.map(async (student: any) => {
    let status = 'sent';
    let providerReference: string | null = null;
    let errorMessage: string | null = null;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: EMAIL_FROM, reply_to: SUPPORT_EMAIL, to: [student.email],
          subject: `New study material: ${material.title}`,
          html: `<h2>${material.title}</h2><p>Hello ${student.name || 'Student'},</p><p>${material.focus}</p><p>Your new material for <strong>${material.course_title}</strong> is available in the student portal.</p><p><a href="https://www.nextclasses.in/student-app">Open Student Portal</a></p><p>NextClasses Academy</p>`,
        }),
      });
      const result: any = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Resend delivery failed');
      providerReference = result.id || null;
    } catch (error: any) {
      status = 'failed'; errorMessage = error?.message || 'Email delivery failed';
    }
    await supabaseRequest('delivery_logs', {
      method: 'POST', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ material_id: material.id, student_id: student.id, channel: 'email', status, provider_reference: providerReference, error_message: errorMessage }),
    });
  }));
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      if (!adminAuthorized(req)) return res.status(401).json({ error: 'Admin authorization failed' });
      const status = encodeURIComponent(String(req.query?.status || 'draft'));
      const filter = status === 'review' ? 'status=in.(draft,approved)' : `status=eq.${status}`;
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      const dateFilter = status === 'review' ? `&material_date=eq.${today}` : '';
      const rows = await supabaseRequest(`daily_materials?${filter}${dateFilter}&order=material_date.desc,course_title.asc&limit=200`);
      const generationRuns = status === 'review' ? await supabaseRequest(`lesson_generation_runs?material_date=eq.${today}&select=course_id,status,error_code,error_message,updated_at,lease_until`) : [];
      return res.status(200).json({ generationRuns, materials: status === 'review' ? (rows || []).filter((row: any) => isCourseOpenForEnrollment({id: row.course_id})) : rows });
    }
    if (req.method === 'PATCH') {
      if (!adminAuthorized(req)) return res.status(401).json({ error: 'Admin authorization failed' });
      const id = String(req.body?.id || '');
      const status = String(req.body?.status || '');
      if (!id || !['draft', 'approved', 'published', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid material update' });
      const existing = await supabaseRequest(`daily_materials?id=eq.${encodeURIComponent(id)}&limit=1`);
      if (!existing?.[0]) return res.status(404).json({ error: 'Material not found' });
      if (status === 'draft' && existing[0].status !== 'draft') return res.status(409).json({ error: 'Only an unpublished draft can be saved as a draft.' });
      const now = new Date().toISOString();
      const editable: Record<string, unknown> = {};
      for (const field of ['title', 'focus']) {
        if (typeof req.body?.[field] === 'string') editable[field] = req.body[field].trim();
      }
      for (const field of ['lesson', 'practice', 'answers']) {
        if (Array.isArray(req.body?.[field])) editable[field] = req.body[field].map((item: unknown) => String(item).trim()).filter(Boolean);
      }
      if (Array.isArray(req.body?.visuals)) editable.visuals = req.body.visuals;
      if (['approved', 'published'].includes(status)) {
        try {
          const candidate = validateLesson({ ...existing[0], ...editable });
          const marker = qualityMarker(candidate);
          if (existing[0].generated_by !== marker) {
            if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'Content review needs the website OpenAI API key. The lesson remains unpublished.' });
            const course = COURSES_DATA.find(item => item.id === existing[0].course_id);
            if (!course) return res.status(422).json({ error: 'This lesson course is not in the current catalogue.' });
            await reviewLesson(candidate, course);
          }
          Object.assign(editable, candidate, { generated_by: marker });
        } catch (error) {
          return res.status(error instanceof GenerationError && error.code.startsWith('lesson_') ? 422 : 503).json({ error: error instanceof GenerationError ? error.message : 'The content review could not complete. The lesson was not approved or published.' });
        }
      }
      const updated = await supabaseRequest(`daily_materials?id=eq.${encodeURIComponent(id)}&status=eq.${encodeURIComponent(existing[0].status)}${existing[0].reviewed_at ? `&reviewed_at=eq.${encodeURIComponent(existing[0].reviewed_at)}` : '&reviewed_at=is.null'}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...editable, status, reviewed_at: now, ...(status === 'draft' ? {} : { reviewed_by: 'Nextclasses Admin' }), ...(status === 'published' ? { published_at: now } : {}) }),
      });
      if (!updated?.length) return res.status(409).json({ error: 'The lesson status changed. Refresh before editing.' });
      if (status === 'published' && existing[0].status !== 'published') {
        const published = await supabaseRequest(`daily_materials?id=eq.${encodeURIComponent(id)}&limit=1`);
        if (published?.[0]) await notifyPublishedMaterial(published[0]);
      }
      return res.status(200).json({ success: true });
    }
    if (req.method === 'POST') {
      const identifier = loginIdentifier(req.body?.identifier);
      const password = String(req.body?.password || '').trim();
      const courseId = String(req.body?.courseId || '');
      if (!identifier || !password || !courseId) return res.status(400).json({ error: 'Login and course are required' });
      const encoded = encodeURIComponent(identifier);
    const usernamePattern = encodeURIComponent(identifier.replace(/([\\%_*])/g, '\\$1'));
      const students = await supabaseRequest(`students?or=(username.ilike.${usernamePattern},email.eq.${encoded})&active=eq.true&limit=1`);
      const student = students?.[0];
      if (!student || student.password_hash !== passwordHash(password)) return res.status(401).json({ error: 'Invalid student credentials' });
      if (tuitionAccessRequired(student,courseId)) return res.status(403).json({ error: 'Activate ₹100 one-time lifetime school tuition using your existing account on the homepage.' });
      const enrollments = await supabaseRequest(`enrollments?student_id=eq.${student.id}&course_id=eq.${encodeURIComponent(courseId)}&limit=1`);
      if (!enrollments?.length) return res.status(403).json({ error: 'This course is not enrolled' });
      const materialId = String(req.body?.materialId || '');
      const action = String(req.body?.action || '');
      if (materialId && ['opened', 'completed'].includes(action)) {
        const allowed = await supabaseRequest(`daily_materials?id=eq.${encodeURIComponent(materialId)}&course_id=eq.${encodeURIComponent(courseId)}&status=eq.published&limit=1`);
        if (!allowed?.length) return res.status(404).json({ error: 'Published material not found' });
        const now = new Date().toISOString();
        await supabaseRequest('student_progress?on_conflict=student_id,material_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ student_id: student.id, material_id: materialId, opened_at: now, ...(action === 'completed' ? { completed_at: now } : {}) }),
        });
      }
      const rows = await supabaseRequest(`daily_materials?course_id=eq.${encodeURIComponent(courseId)}&status=eq.published&order=material_date.desc&limit=30`);
      const progress = await supabaseRequest(`student_progress?student_id=eq.${student.id}&select=material_id,opened_at,completed_at`);
      return res.status(200).json({ materials: rows, progress });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(503).json({ error: error.message || 'Material service unavailable' });
  }
}
