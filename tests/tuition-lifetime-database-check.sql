-- Disposable test accounts only. Always rolled back; no payment or email is sent.
begin;
do $$
declare suffix text:=replace(gen_random_uuid()::text,'-',''); e text; sid uuid; other_id uuid; a jsonb; receipt text; ord text; denied boolean; n integer;
begin
 e:='lifetime-'||suffix||'@example.invalid'; receipt:='pay_'||suffix; ord:='order_'||suffix;
 assert not public.request_school_tuition_trial(e,8,'code','state-ncert','Imaginary State');
 assert public.request_school_tuition_trial(e,8,'code','state-ncert','Kerala');
 a:=public.claim_school_tuition_trial(e,'code','dummy-hash');sid:=(a->>'id')::uuid;
 assert (a->>'tuitionState')='Kerala';
 assert exists(select 1 from public.students where id=sid and account_kind='trial' and tuition_board='state-ncert' and tuition_state='Kerala');
 -- Existing paid accounts are not grandfathered into the lifetime plan.
 update public.students set account_kind='paid' where id=sid;
 assert not exists(select 1 from public.tuition_lifetime_access where student_id=sid);
 denied:=false;begin perform public.promote_tuition_class(sid,9);exception when others then denied:=true;end;assert denied,'Unpaid promotion accepted';
 denied:=false;begin perform public.activate_tuition_lifetime(sid,'course-cbse-class-8',receipt,ord,9999);exception when others then denied:=true;end;assert denied,'Wrong amount accepted';
 denied:=false;begin perform public.activate_tuition_lifetime(sid,'course-international-yoga',receipt,ord,10000);exception when others then denied:=true;end;assert denied,'Yoga granted through tuition';
 denied:=false;begin perform public.activate_tuition_lifetime(sid,'course-cbse-class-9',receipt,ord,10000);exception when others then denied:=true;end;assert denied,'Unassigned class accepted';
 insert into public.enrollments(student_id,course_id,course_title,payment_amount) values(sid,'course-international-yoga','Existing separate yoga',500),(sid,'course-aissee-sainik-6','Existing separate entrance',1499);
 a:=public.activate_tuition_lifetime(sid,'course-cbse-class-8',receipt,ord,10000);
 assert (a->>'lifetime')::boolean and (a->>'currentGrade')::integer=8;
 assert exists(select 1 from public.students where id=sid and account_kind='tuition_lifetime' and access_expires_at is null and password_hash='dummy-hash');
 assert (select count(*) from public.tuition_lifetime_payments where student_id=sid)=1;
 a:=public.activate_tuition_lifetime(sid,'course-cbse-class-8',receipt,ord,10000);
 assert (select count(*) from public.tuition_lifetime_payments where student_id=sid)=1,'Retry duplicated receipt';
 denied:=false;begin perform public.activate_tuition_lifetime(sid,'course-cbse-class-8',receipt||'extra',ord||'extra',10000);exception when others then denied:=true;end;assert denied,'Second purchase accepted';
 a:=public.promote_tuition_class(sid,9);assert (a->>'currentGrade')::integer=9;
 assert not exists(select 1 from public.enrollments where student_id=sid and course_id='course-cbse-class-8');
 assert exists(select 1 from public.enrollments where student_id=sid and course_id='course-cbse-class-9');
 assert (select count(*) from public.enrollments where student_id=sid and course_id in ('course-international-yoga','course-aissee-sainik-6'))=2,'Other enrolments changed';
 assert (select tuition_state from public.students where id=sid)='Kerala';
 -- A webhook replay after promotion must not reset the class.
 a:=public.activate_tuition_lifetime(sid,'course-cbse-class-8',receipt,ord,10000);assert (a->>'currentGrade')::integer=9;
 a:=public.promote_tuition_class(sid,9);assert (select count(*) from public.tuition_class_promotions where student_id=sid)=1;
 denied:=false;begin perform public.promote_tuition_class(sid,8);exception when others then denied:=true;end;assert denied,'Downgrade accepted';
 denied:=false;begin perform public.promote_tuition_class(sid,13);exception when others then denied:=true;end;assert denied,'Invalid grade accepted';
 -- Delayed historical monthly payment cannot downgrade lifetime access.
 a:=public.activate_tuition_month(sid,'course-cbse-class-9','pay_old'||suffix,'order_old'||suffix,30000);
 assert exists(select 1 from public.students where id=sid and account_kind='tuition_lifetime' and access_expires_at is null),'Legacy webhook downgraded lifetime';
 for n in 1..5 loop assert public.consume_trial_usage(sid,'question');end loop;
 assert not public.consume_trial_usage(sid,'question'),'Daily limit exceeded';
 assert public.consume_trial_usage(sid,'speech'),'Independent allowance missing';
 update public.students set active=false where id=sid;
 assert not public.consume_trial_usage(sid,'speech'),'Inactive account accepted';
 denied:=false;begin perform public.promote_tuition_class(sid,10);exception when others then denied:=true;end;assert denied,'Inactive promotion accepted';
 -- A second, CBSE trial records the right board and gets no automatic lifetime grant.
 e:='cbse-'||suffix||'@example.invalid';assert public.request_school_tuition_trial(e,5,'code2','cbse','');
 a:=public.claim_school_tuition_trial(e,'code2','dummy-hash2');other_id:=(a->>'id')::uuid;
 assert (a->>'tuitionBoard')='cbse';assert not exists(select 1 from public.tuition_lifetime_access where student_id=other_id);
 denied:=false;begin perform public.activate_tuition_lifetime(other_id,'course-cbse-class-5',receipt,ord,10000);exception when others then denied:=true;end;assert denied,'Receipt reused across accounts';
 assert not has_table_privilege('anon','public.tuition_lifetime_access','SELECT');
 assert not has_table_privilege('authenticated','public.tuition_lifetime_payments','INSERT');
 assert not has_function_privilege('anon','public.promote_tuition_class(uuid,integer)','EXECUTE');
 assert not has_function_privilege('authenticated','public.activate_tuition_lifetime(uuid,text,text,text,integer)','EXECUTE');
end $$;
rollback;
select 'Lifetime payment, promotion, state profile, replay, legacy isolation, quota and role checks passed; all fixtures rolled back' as result;
