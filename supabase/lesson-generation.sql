-- Server-only run diagnostics and a fifteen-minute per-course lease.
create table if not exists public.lesson_generation_runs (
  material_date date not null,
  course_id text not null,
  run_id uuid not null,
  status text not null,
  run_count integer not null default 1,
  error_code text,
  error_message text,
  lease_until timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (material_date, course_id)
);
alter table public.lesson_generation_runs enable row level security;
revoke all on public.lesson_generation_runs from public, anon, authenticated;
grant select, insert, update on public.lesson_generation_runs to service_role;
create or replace function public.claim_lesson_generation(p_course_id text, p_material_date date, p_run_id uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare claimed integer;
begin
  insert into public.lesson_generation_runs (material_date, course_id, run_id, status, lease_until)
  values (p_material_date, p_course_id, p_run_id, 'in_progress', now() + interval '15 minutes')
  on conflict (material_date, course_id) do update
    set run_id = excluded.run_id, status = 'in_progress',
        run_count = public.lesson_generation_runs.run_count + 1,
        error_code = null, error_message = null,
        lease_until = excluded.lease_until, updated_at = now()
    where public.lesson_generation_runs.status <> 'in_progress'
       or public.lesson_generation_runs.lease_until < now();
  get diagnostics claimed = row_count;
  return claimed = 1;
end;
$$;
revoke all on function public.claim_lesson_generation(text,date,uuid) from public, anon, authenticated;
grant execute on function public.claim_lesson_generation(text,date,uuid) to service_role;

alter table public.daily_materials add column if not exists visuals jsonb not null default '[]'::jsonb;
-- Applied once through the tracked production migration lesson_teaching_visuals.
alter table public.daily_materials add constraint daily_materials_visuals_array
  check (jsonb_typeof(visuals)='array' and jsonb_array_length(visuals)<=2);

-- Diagnostics remain server-only under the same RLS and grants.
alter table public.lesson_generation_runs add column if not exists diagnostics jsonb not null default '{}'::jsonb;
