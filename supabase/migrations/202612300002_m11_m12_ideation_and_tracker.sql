-- ============================================================================
-- Milestones 11 & 12: Ideation & 2026 Strategy Project Tracker
-- ============================================================================

-- Add Strategic Lead flag on profiles so a designated Group Strategic Lead
-- can view all SBU trackers regardless of their home SBU.
alter table public.profiles
  add column if not exists is_strategic_lead boolean not null default false;

create or replace function public.is_group_strategic_lead()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and employment_status = 'active'
      and (
        role in ('super_admin', 'group_executive')
        or is_strategic_lead = true
        or department = 'Strategic Management'
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- Milestone 11: Ideation
-- ----------------------------------------------------------------------------
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null default 'Process Improvement',
  scope text not null check (scope in ('sbu', 'group')) default 'sbu',
  business_unit_id text not null references public.business_units(id),
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  status text not null check (
    status in ('submitted', 'under_validation', 'approved_for_implementation', 'implemented', 'rejected')
  ) default 'submitted',
  validator_notes text,
  validated_by uuid references public.profiles(id),
  upvotes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ideas enable row level security;

create policy "Read ideas by SBU or Group-Wide scope"
  on public.ideas for select to authenticated
  using (
    public.is_active_employee()
    and (
      scope = 'group'
      or business_unit_id = public.current_user_sbu()
      or public.is_group_strategic_lead()
    )
  );

create policy "Employees submit ideas"
  on public.ideas for insert to authenticated
  with check (
    public.is_active_employee()
    and author_id = auth.uid()
  );

create policy "Authorised validators update ideas"
  on public.ideas for update to authenticated
  using (
    public.is_active_employee()
    and (
      author_id = auth.uid()
      or public.is_group_strategic_lead()
      or public.current_user_role() in ('sbu_admin', 'dept_admin', 'manager_approver')
    )
  );

-- ----------------------------------------------------------------------------
-- Milestone 12: 2026 Strategy Implementation Project Tracker
-- ----------------------------------------------------------------------------
create table if not exists public.strategy_tracker_items (
  id uuid primary key default gen_random_uuid(),
  business_unit_id text not null references public.business_units(id),
  unit_label text not null,
  initiative_no text not null,
  initiative_title text not null,
  sub_initiative_no text,
  sub_initiative_title text,
  activity_no text,
  activity_title text,
  sub_activity_no text,
  sub_activity_title text,
  responsible_unit text,
  responsible_position text,
  responsible_name text,
  planned_start_date date,
  planned_end_date date,
  actual_start_date date,
  actual_end_date date,
  staff_remarks text,
  supervisor_remarks text,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.strategy_tracker_items enable row level security;

-- SBU users see only their SBU tracker; Group Strategic Lead sees all SBU trackers
create policy "SBU-scoped or Strategic Lead read strategy_tracker_items"
  on public.strategy_tracker_items for select to authenticated
  using (
    public.is_active_employee()
    and (
      business_unit_id = public.current_user_sbu()
      or public.is_group_strategic_lead()
    )
  );

create policy "SBU members and Strategic Lead insert strategy_tracker_items"
  on public.strategy_tracker_items for insert to authenticated
  with check (
    public.is_active_employee()
    and (
      business_unit_id = public.current_user_sbu()
      or public.is_group_strategic_lead()
    )
  );

create policy "SBU members and Strategic Lead update strategy_tracker_items"
  on public.strategy_tracker_items for update to authenticated
  using (
    public.is_active_employee()
    and (
      business_unit_id = public.current_user_sbu()
      or public.is_group_strategic_lead()
    )
  );

-- Seed sample Strategy Tracker items from attached 2026 Excel template
insert into public.strategy_tracker_items (
  business_unit_id, unit_label, initiative_no, initiative_title,
  sub_initiative_no, sub_initiative_title, activity_no, activity_title,
  responsible_unit, responsible_position, responsible_name,
  planned_start_date, planned_end_date, notes
) values
  (
    'sbu-1', 'Oceanklass Solutions Limited', '1', 'Integrated Logistics Hub',
    '1.1', 'Architectural Works', '1.1.1', 'Site Survey & Concept Design',
    'Projects', 'Responsible Officer', 'Lucky Emuemukoro',
    '2026-01-24', '2026-01-31', 'Some activities to run in parallel'
  ),
  (
    'sbu-5', 'Timpher Agro Allied & Farm', '1', 'Piggery',
    '1.1', 'Facility & Stock Expansion', '1.1.1', 'Pen Construction & Biosecurity Setup',
    'Farm Operations', 'Responsible Officer', 'Ese Gbirika',
    '2026-02-02', '2026-02-19', 'Some activities to run in parallel'
  ),
  (
    'sbu-2', 'OCI Travels & Tourism', '1', 'Digital Booking & Corporate Travel Desk',
    '1.1', 'Corporate SLA Onboarding', '1.1.1', 'GDS & Corporate Portal Integration',
    'Operations', 'Responsible Officer', 'Onyebuchi Ndubuisi',
    '2026-02-02', '2026-04-04', 'Phase 1 corporate rollout'
  )
on conflict do nothing;
