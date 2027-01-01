-- Additive mobile-as-identifier school signup. No SIM-ownership claim, no SMS provider.
-- Existing email accounts, payments, course assignments and password hashes are preserved.
begin;
alter table public.students alter column email drop not null;
alter table public.students add column if not exists mobile_login boolean not null default false;
create table if not exists public.school_account_limits (
 bucket text not null, usage_day date not null, used integer not null default 0,
 primary key(bucket,usage_day)
);
create table if not exists public.school_account_recovery (
 student_id uuid primary key references public.students(id) on delete cascade,
 secret_hash text not null check(secret_hash ~ '^[a-f0-9]{64}$'),
 updated_at timestamptz not null default now()
);
create table if not exists public.school_contact_email_codes (
 student_id uuid primary key references public.students(id) on delete cascade,
 email text not null, code_hash text not null, expires_at timestamptz not null,
 attempts integer not null default 0, sent_at timestamptz not null default now(),
 sent_day date not null, sent_count integer not null default 1, consumed boolean not null default false
);
alter table public.school_account_limits enable row level security;
alter table public.school_account_recovery enable row level security;
alter table public.school_contact_email_codes enable row level security;
revoke all on public.school_account_limits,public.school_account_recovery,public.school_contact_email_codes from public,anon,authenticated;
grant select,insert,update,delete on public.school_account_limits,public.school_account_recovery,public.school_contact_email_codes to service_role;
create or replace function public.reserve_school_account_request(p_bucket text,p_limit integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare n integer; d date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if p_bucket is null or length(p_bucket)>160 or p_limit not between 1 and 1000 then return false; end if;
 insert into public.school_account_limits(bucket,usage_day,used) values(p_bucket,d,1)
 on conflict(bucket,usage_day) do update set used=public.school_account_limits.used+1 where public.school_account_limits.used<p_limit returning used into n;
 return n is not null;
end $$;
create or replace function public.create_mobile_tuition_account(p_mobile text,p_grade integer,p_board text,p_state text,p_password_hash text,p_recovery_hash text,p_network_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.students; cid text;
begin
 if p_mobile is null or p_mobile !~ '^[6-9][0-9]{9}$' or p_grade is null or p_grade not between 5 and 12 or p_board is null or p_board not in ('cbse','state-ncert') or p_state is null or (p_board='cbse' and p_state<>'') or (p_board='state-ncert' and length(p_state) not between 2 and 80) or p_password_hash is null or p_password_hash !~ '^[a-f0-9]{64}$' or p_recovery_hash is null or p_recovery_hash !~ '^[a-f0-9]{64}$' or p_network_hash is null or p_network_hash !~ '^[a-f0-9]{64}$' then return null; end if;
 perform pg_advisory_xact_lock(hashtextextended('mobile-school:'||p_mobile,0));
 if exists(select 1 from public.students where username=p_mobile or regexp_replace(coalesce(phone,''),'[^0-9]','','g') in (p_mobile,'91'||p_mobile)) then return null; end if;
 if not public.reserve_school_account_request('signup:'||p_network_hash,5) then return null; end if;
 if not public.reserve_school_account_request('signup:global',100) then return null; end if;
 cid:='course-cbse-class-'||p_grade;
 insert into public.students(payment_id,name,email,phone,username,password_hash,account_kind,access_expires_at,tuition_board,tuition_state,mobile_login)
 values('trial_mobile_'||gen_random_uuid(),'Parent-managed learner',null,'+91'||p_mobile,p_mobile,p_password_hash,'trial',now()+interval '30 days',p_board,p_state,true) returning * into s;
 insert into public.enrollments(student_id,course_id,course_title,payment_amount) values(s.id,cid,'NCERT-based Class '||p_grade||' Tuition — All Offered Subjects',0);
 insert into public.school_account_recovery(student_id,secret_hash) values(s.id,p_recovery_hash);
 return jsonb_build_object('id',s.id,'name',s.name,'email','','phone',s.phone,'username',s.username,'mobileLogin',true,'courseId',cid,'courseTitle','NCERT-based Class '||p_grade||' Tuition — All Offered Subjects','enrolledCourseIds',jsonb_build_array(cid),'trialExpiresAt',s.access_expires_at,'tuitionBoard',p_board,'tuitionState',p_state);
end $$;
create or replace function public.recover_mobile_tuition_account(p_mobile text,p_recovery_hash text,p_password_hash text,p_next_recovery_hash text,p_network_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare s public.students; r public.school_account_recovery;
begin
 if p_mobile is null or p_mobile !~ '^[6-9][0-9]{9}$' or p_recovery_hash is null or p_recovery_hash !~ '^[a-f0-9]{64}$' or p_password_hash is null or p_password_hash !~ '^[a-f0-9]{64}$' or p_next_recovery_hash is null or p_next_recovery_hash !~ '^[a-f0-9]{64}$' or p_network_hash is null or p_network_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 if not public.reserve_school_account_request('recovery-network:'||p_network_hash,20) then return false; end if;
 if not public.reserve_school_account_request('recovery-mobile:'||p_mobile,5) then return false; end if;
 select * into s from public.students where username=p_mobile and mobile_login and active for update;
 if not found then return false; end if;
 select * into r from public.school_account_recovery where student_id=s.id for update;
 if not found or r.secret_hash<>p_recovery_hash then return false; end if;
 update public.students set password_hash=p_password_hash where id=s.id;
 update public.school_account_recovery set secret_hash=p_next_recovery_hash,updated_at=now() where student_id=s.id;
 return true;
end $$;
create or replace function public.request_mobile_contact_email(p_student_id uuid,p_password_hash text,p_email text,p_code_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare s public.students; r public.school_contact_email_codes; d date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 select * into s from public.students where id=p_student_id and active and mobile_login and password_hash=p_password_hash for update;
 if not found or (s.email is not null and s.email<>p_email) or p_email is null or length(p_email)>200 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or p_code_hash is null or p_code_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 if exists(select 1 from public.students where lower(email)=p_email and id<>s.id) then return false; end if;
 select * into r from public.school_contact_email_codes where student_id=s.id for update;
 if found and (r.sent_at>now()-interval '60 seconds' or (r.sent_day=d and r.sent_count>=5)) then return false; end if;
 insert into public.school_contact_email_codes(student_id,email,code_hash,expires_at,sent_day) values(s.id,p_email,p_code_hash,now()+interval '10 minutes',d)
 on conflict(student_id) do update set email=p_email,code_hash=p_code_hash,expires_at=now()+interval '10 minutes',attempts=0,sent_at=now(),sent_day=d,sent_count=case when public.school_contact_email_codes.sent_day=d then public.school_contact_email_codes.sent_count+1 else 1 end,consumed=false;
 return true;
end $$;
create or replace function public.confirm_mobile_contact_email(p_student_id uuid,p_password_hash text,p_email text,p_code_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare s public.students; r public.school_contact_email_codes;
begin
 select * into s from public.students where id=p_student_id and active and mobile_login and password_hash=p_password_hash for update;
 if not found or (s.email is not null and s.email<>p_email) then return false; end if;
 select * into r from public.school_contact_email_codes where student_id=s.id for update;
 if not found or r.consumed or r.expires_at<=now() or r.attempts>=5 or r.email<>p_email then return false; end if;
 if r.code_hash<>p_code_hash then update public.school_contact_email_codes set attempts=attempts+1 where student_id=s.id; return false; end if;
 -- Serialize duplicate-email attachments; never silently merge accounts.
 perform pg_advisory_xact_lock(hashtextextended('school-email:'||p_email,0));
 if exists(select 1 from public.students where lower(email)=p_email and id<>s.id) then return false; end if;
 update public.students set email=p_email where id=s.id;
 update public.school_contact_email_codes set consumed=true where student_id=s.id;
 return true;
end $$;
revoke all on function public.reserve_school_account_request(text,integer),public.create_mobile_tuition_account(text,integer,text,text,text,text,text),public.recover_mobile_tuition_account(text,text,text,text,text),public.request_mobile_contact_email(uuid,text,text,text),public.confirm_mobile_contact_email(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_school_account_request(text,integer),public.create_mobile_tuition_account(text,integer,text,text,text,text,text),public.recover_mobile_tuition_account(text,text,text,text,text),public.request_mobile_contact_email(uuid,text,text,text),public.confirm_mobile_contact_email(uuid,text,text,text) to service_role;
commit;
