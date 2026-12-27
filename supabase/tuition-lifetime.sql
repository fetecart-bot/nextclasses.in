-- Apply AFTER trial-access.sql and tuition-monthly.sql, BEFORE this application release.
-- No grandfathering: every tuition account buys INR100 to activate lifetime access.
-- Historical monthly receipts remain immutable; existing entrance/yoga records are untouched.
begin;
alter table public.students add column if not exists tuition_board text not null default 'cbse';
alter table public.students add column if not exists tuition_state text not null default '';
alter table public.trial_requests add column if not exists tuition_board text not null default 'cbse';
alter table public.trial_requests add column if not exists tuition_state text not null default '';
create table if not exists public.tuition_lifetime_access (
 student_id uuid primary key references public.students(id),
 current_grade integer not null check(current_grade between 5 and 12),
 payment_id text unique not null, granted_at timestamptz not null default now()
);
create table if not exists public.tuition_lifetime_payments (
 payment_id text primary key, order_id text unique not null,
 student_id uuid not null references public.students(id),
 course_id text not null check(course_id ~ '^course-cbse-class-([5-9]|1[0-2])$'),
 amount_paise integer not null check(amount_paise=10000), created_at timestamptz not null default now()
);
create table if not exists public.tuition_class_promotions (
 id bigint generated always as identity primary key,
 student_id uuid not null references public.students(id),
 from_grade integer not null, to_grade integer not null,
 created_at timestamptz not null default now(),
 check(from_grade>=5 and to_grade<=12 and to_grade>from_grade)
);
alter table public.tuition_lifetime_access enable row level security;
alter table public.tuition_lifetime_payments enable row level security;
alter table public.tuition_class_promotions enable row level security;
revoke all on public.tuition_lifetime_access,public.tuition_lifetime_payments,public.tuition_class_promotions from public,anon,authenticated;
grant select,insert,update,delete on public.tuition_lifetime_access,public.tuition_lifetime_payments,public.tuition_class_promotions to service_role;

create or replace function public.activate_tuition_lifetime(p_student_id uuid,p_course_id text,p_payment_id text,p_order_id text,p_amount integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.students; saved public.tuition_lifetime_payments; a public.tuition_lifetime_access; g integer;
begin
 select * into s from public.students where id=p_student_id and active for update;
 if not found then raise exception 'Account unavailable'; end if;
 if p_course_id is null or p_course_id !~ '^course-cbse-class-([5-9]|1[0-2])$' or p_amount is distinct from 10000 or p_payment_id is null or p_payment_id !~ '^pay_[a-zA-Z0-9]+$' or p_order_id is null or p_order_id !~ '^order_[a-zA-Z0-9]+$' then raise exception 'Payment mismatch'; end if;
 select * into saved from public.tuition_lifetime_payments where payment_id=p_payment_id;
 if found then
  if saved.student_id<>p_student_id or saved.course_id<>p_course_id or saved.order_id<>p_order_id or saved.amount_paise<>p_amount then raise exception 'Receipt mismatch'; end if;
  select * into a from public.tuition_lifetime_access where student_id=p_student_id;
  return jsonb_build_object('lifetime',true,'currentGrade',a.current_grade,'courseId','course-cbse-class-'||a.current_grade);
 end if;
 if exists(select 1 from public.tuition_lifetime_access where student_id=p_student_id) then raise exception 'Lifetime already active; do not pay again. Contact support for duplicate payments'; end if;
 if not exists(select 1 from public.enrollments where student_id=p_student_id and course_id=p_course_id) then raise exception 'Class not assigned'; end if;
 g:=substring(p_course_id from '([0-9]+)$')::integer;
 insert into public.tuition_lifetime_payments(payment_id,order_id,student_id,course_id,amount_paise) values(p_payment_id,p_order_id,p_student_id,p_course_id,p_amount);
 insert into public.tuition_lifetime_access(student_id,current_grade,payment_id) values(p_student_id,g,p_payment_id);
 update public.students set account_kind='tuition_lifetime',access_expires_at=null where id=p_student_id;
 return jsonb_build_object('lifetime',true,'currentGrade',g,'courseId',p_course_id);
end $$;

create or replace function public.promote_tuition_class(p_student_id uuid,p_grade integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.students; a public.tuition_lifetime_access; cid text;
begin
 select * into s from public.students where id=p_student_id and active for update;
 if not found or s.account_kind<>'tuition_lifetime' then raise exception 'Lifetime payment required'; end if;
 select * into a from public.tuition_lifetime_access where student_id=p_student_id for update;
 if not found or p_grade is null or p_grade<5 or p_grade>12 or p_grade<a.current_grade then raise exception 'Choose a higher supported class'; end if;
 cid:='course-cbse-class-'||p_grade;
 if p_grade=a.current_grade then return jsonb_build_object('lifetime',true,'currentGrade',p_grade,'courseId',cid); end if;
 -- Keep prior materials and progress records; only replace the active school assignment.
 -- Do not touch separately purchased entrance or yoga enrolments.
 delete from public.enrollments where student_id=p_student_id and course_id ~ '^course-cbse-class-([5-9]|1[0-2])$';
 insert into public.enrollments(student_id,course_id,course_title,payment_amount) values(p_student_id,cid,'NCERT-based Class '||p_grade||' Tuition — All Offered Subjects',0);
 insert into public.tuition_class_promotions(student_id,from_grade,to_grade) values(p_student_id,a.current_grade,p_grade);
 update public.tuition_lifetime_access set current_grade=p_grade where student_id=p_student_id;
 return jsonb_build_object('lifetime',true,'currentGrade',p_grade,'courseId',cid);
end $$;

create or replace function public.request_school_tuition_trial(p_email text,p_grade integer,p_code_hash text,p_board text,p_state text)
returns boolean language plpgsql security definer set search_path='' as $$
declare accepted boolean;
begin
 if not ((p_board='cbse' and p_state='') or (p_board='state-ncert' and p_state=any(array['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']))) then return false; end if;
 accepted:=public.request_tuition_trial(p_email,p_grade,p_code_hash);
 if accepted then update public.trial_requests set tuition_board=p_board,tuition_state=p_state where email=p_email and code_hash=p_code_hash and not consumed; end if;
 return accepted;
end $$;

create or replace function public.claim_school_tuition_trial(p_email text,p_code_hash text,p_password_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare account jsonb; r public.trial_requests;
begin
 select * into r from public.trial_requests where email=p_email for update;
 account:=public.claim_tuition_trial(p_email,p_code_hash,p_password_hash);
 if account is null then return null; end if;
 update public.students set tuition_board=r.tuition_board,tuition_state=r.tuition_state where id=(account->>'id')::uuid;
 update public.enrollments set course_title='NCERT-based Class '||r.grade||' Tuition — All Offered Subjects' where student_id=(account->>'id')::uuid and course_id=(account->>'courseId');
 return account||jsonb_build_object('tuitionLifetime',false,'tuitionBoard',r.tuition_board,'tuitionState',r.tuition_state,'courseTitle','NCERT-based Class '||r.grade||' Tuition — All Offered Subjects');
end $$;

create or replace function public.consume_trial_usage(p_student_id uuid,p_kind text)
returns boolean language plpgsql security definer set search_path='' as $$
declare n integer; today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if p_kind is null or p_kind not in ('question','speech','transcription') then return false; end if;
 if not exists(select 1 from public.students where id=p_student_id and active and ((account_kind in ('trial','monthly') and access_expires_at>now()) or (account_kind='tuition_lifetime' and exists(select 1 from public.tuition_lifetime_access where student_id=p_student_id)))) then return false; end if;
 insert into public.trial_daily_usage(student_id,usage_date,kind,used) values(p_student_id,today,p_kind,1)
 on conflict(student_id,usage_date,kind) do update set used=public.trial_daily_usage.used+1 where public.trial_daily_usage.used<5 returning used into n;
 return n is not null;
end $$;
revoke all on function public.activate_tuition_lifetime(uuid,text,text,text,integer),public.promote_tuition_class(uuid,integer),public.request_school_tuition_trial(text,integer,text,text,text),public.claim_school_tuition_trial(text,text,text),public.consume_trial_usage(uuid,text) from public,anon,authenticated;
grant execute on function public.activate_tuition_lifetime(uuid,text,text,text,integer),public.promote_tuition_class(uuid,integer),public.request_school_tuition_trial(text,integer,text,text,text),public.claim_school_tuition_trial(text,text,text),public.consume_trial_usage(uuid,text) to service_role;
create or replace function public.activate_tuition_month(p_student_id uuid,p_course_id text,p_payment_id text,p_order_id text,p_amount integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.students; saved public.tuition_payments; g integer; fee integer; ending timestamptz;
begin
 select * into s from public.students where id=p_student_id and active for update;
 if not found or s.account_kind not in ('trial','monthly','tuition_lifetime') then raise exception 'Tuition account unavailable'; end if;
 if p_course_id !~ '^course-cbse-class-([5-9]|1[0-2])$' then raise exception 'Invalid class'; end if;
 g:=substring(p_course_id from '([0-9]+)$')::integer;
 fee:=case when g<=7 then 20000 when g<=9 then 30000 else 40000 end;
 if p_amount<>fee or not exists(select 1 from public.enrollments where student_id=p_student_id and course_id=p_course_id) then raise exception 'Course or amount mismatch'; end if;
 select * into saved from public.tuition_payments where payment_id=p_payment_id;
 if found then
  if saved.student_id<>p_student_id or saved.course_id<>p_course_id or saved.order_id<>p_order_id or saved.amount_paise<>p_amount then raise exception 'Payment mismatch'; end if;
  return jsonb_build_object('accessUntil',saved.access_until);
 end if;
 ending:=greatest(now(),coalesce(s.access_expires_at,now()))+interval '1 month';
 insert into public.tuition_payments(payment_id,order_id,student_id,course_id,amount_paise,access_until) values(p_payment_id,p_order_id,p_student_id,p_course_id,p_amount,ending);
 update public.students set account_kind='monthly',access_expires_at=ending where id=p_student_id and account_kind<>'tuition_lifetime';
 return jsonb_build_object('accessUntil',ending);
end $$;

notify pgrst,'reload schema';
commit;
