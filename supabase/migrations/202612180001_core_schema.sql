-- ============================================================================
-- OCI Group Digital Workplace — Core PostgreSQL Schema (PRD v1.1)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.role_code as enum (
    'super_admin',
    'group_executive',
    'sbu_admin',
    'dept_admin',
    'hr_admin',
    'manager_approver',
    'standard_employee',
    'it_agent'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.employment_status as enum ('active', 'suspended', 'terminated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.doc_classification as enum (
    'Group-Wide',
    'SBU-Restricted',
    'Confidential HR',
    'Signed Record'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.doc_lifecycle_status as enum (
    'draft',
    'submitted_for_review',
    'approved',
    'published',
    'superseded',
    'archived',
    'pending_deletion'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.malware_scan_status as enum ('pending_scan', 'clean', 'quarantined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.zoho_sign_status as enum (
    'draft',
    'awaiting_approval',
    'sent',
    'viewed',
    'partially_signed',
    'completed',
    'declined',
    'expired',
    'cancelled',
    'failed'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. Identity & Organisation (Appendix A)
-- ----------------------------------------------------------------------------
create table if not exists public.business_units (
  id text primary key, -- e.g. 'group', 'sbu-1' .. 'sbu-6'
  code text not null unique,
  name text not null,
  sector text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_unit_id text not null references public.business_units(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (name, business_unit_id)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  job_title text not null default 'Employee',
  role public.role_code not null default 'standard_employee',
  business_unit_id text not null default 'group' references public.business_units(id),
  department text not null default 'General',
  work_phone text,
  location text,
  manager_id uuid references public.profiles(id) on delete set null,
  employment_status public.employment_status not null default 'active',
  mfa_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.role_code not null,
  business_unit_id text references public.business_units(id),
  assigned_by uuid references public.profiles(id),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Communications, Events, Learning & Recognition
-- ----------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  body text not null,
  priority text not null check (priority in ('mandatory', 'urgent', 'normal')) default 'normal',
  target_scope text not null default 'All Employees',
  target_business_unit_id text references public.business_units(id),
  author_id uuid references public.profiles(id),
  author_name text not null,
  requires_acknowledgement boolean not null default false,
  attachment_name text,
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  acknowledged_at timestamptz not null default now(),
  unique (announcement_id, user_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  scope text not null default 'All Employees',
  business_unit_id text references public.business_units(id),
  event_date date not null,
  time_label text not null,
  location text not null,
  mode text not null check (mode in ('Online', 'In-Person', 'Hybrid')) default 'Hybrid',
  organiser text not null,
  capacity integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  registered_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table if not exists public.training_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text not null,
  mandatory boolean not null default false,
  target_scope text not null default 'All Employees',
  duration_label text not null,
  storage_object_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.training_completions (
  id uuid primary key default gen_random_uuid(),
  training_id uuid not null references public.training_resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  status text not null check (status in ('Not Started', 'In Progress', 'Completed')) default 'Not Started',
  completed_at timestamptz,
  unique (training_id, user_id)
);

create table if not exists public.recognition_items (
  id uuid primary key default gen_random_uuid(),
  recipient_name text not null,
  recipient_sbu text not null,
  nominated_by text not null,
  badge text not null,
  message text not null,
  is_approved boolean not null default true,
  applause_count integer not null default 0,
  published_at date not null default current_date,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Document Management & Supabase Storage Metadata (Section 6 & 11.1)
-- ----------------------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  document_type text not null,
  category text not null,
  classification public.doc_classification not null default 'Group-Wide',
  business_unit_id text not null default 'group' references public.business_units(id),
  department text,
  owner_user_id uuid references public.profiles(id),
  owner_name text not null,
  current_version_id uuid,
  current_version text not null default 'v1.0',
  workflow_status public.doc_lifecycle_status not null default 'draft',
  retention_category text not null default 'Standard-7Y',
  legal_hold boolean not null default false,
  effective_at date,
  review_due_at date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_number text not null,
  bucket_id text not null check (
    bucket_id in (
      'group-documents',
      'sbu-documents',
      'hr-confidential',
      'signed-documents',
      'training-resources',
      'temporary-uploads'
    )
  ),
  object_path text not null,
  original_filename text not null,
  detected_mime_type text,
  size_bytes bigint,
  checksum_sha256 text,
  scan_status public.malware_scan_status not null default 'pending_scan',
  scan_completed_at timestamptz,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (document_id, version_number)
);

alter table public.documents
  drop constraint if exists fk_documents_current_version;
alter table public.documents
  add constraint fk_documents_current_version
  foreign key (current_version_id) references public.document_versions(id) on delete set null;

create table if not exists public.document_reviews (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_id uuid references public.document_versions(id) on delete cascade,
  reviewer_id uuid references public.profiles(id),
  decision text not null check (decision in ('approved', 'rejected', 'changes_requested')),
  comments text,
  decided_at timestamptz not null default now()
);

create table if not exists public.document_access_events (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_id uuid references public.document_versions(id),
  actor_id uuid references public.profiles(id),
  access_method text not null check (access_method in ('signed_url', 'stream', 'denied')),
  outcome text not null check (outcome in ('Allowed', 'Blocked')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Zoho Sign & OCI RAMS Integrations (Sections 7 & 8)
-- ----------------------------------------------------------------------------
create table if not exists public.signing_transactions (
  id uuid primary key default gen_random_uuid(),
  zoho_request_id text not null unique,
  title text not null,
  source_document_id uuid references public.documents(id) on delete set null,
  source_document_title text not null,
  initiator_id uuid references public.profiles(id),
  initiator_name text not null,
  business_unit_id text not null default 'group' references public.business_units(id),
  signers jsonb not null default '[]'::jsonb,
  status public.zoho_sign_status not null default 'draft',
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.signing_artifacts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.signing_transactions(id) on delete cascade,
  artifact_type text not null check (artifact_type in ('source', 'executed', 'evidence')),
  bucket_id text not null default 'signed-documents',
  object_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.rams_references (
  id uuid primary key default gen_random_uuid(),
  rams_ref text not null unique,
  title text not null,
  category text not null,
  requester_id uuid references public.profiles(id),
  requester_name text not null,
  business_unit_id text not null default 'group' references public.business_units(id),
  current_approver text not null,
  next_action text not null,
  status text not null,
  deep_link text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('zoho_sign', 'rams', 'malware_scanner')),
  idempotency_key text not null unique,
  correlation_id text,
  event_type text not null,
  processing_state text not null check (processing_state in ('received', 'processed', 'failed')),
  payload_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. Self-Service, IT Service Desk, Security Incidents & Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.self_service_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  business_unit_id text not null references public.business_units(id),
  form_type text not null,
  summary text not null,
  status text not null check (status in ('Submitted', 'Under HR Review', 'Completed')) default 'Submitted',
  submitted_at timestamptz not null default now()
);

create table if not exists public.service_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_ref text not null unique,
  title text not null,
  category text not null,
  urgency text not null check (urgency in ('Low', 'Medium', 'High', 'Critical')) default 'Medium',
  status text not null check (status in ('Open', 'Triaged', 'In Progress', 'Resolved')) default 'Open',
  requester_id uuid not null references public.profiles(id),
  requester_name text not null,
  business_unit_id text not null references public.business_units(id),
  assignee_id uuid references public.profiles(id),
  assignee_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.security_incidents (
  id uuid primary key default gen_random_uuid(),
  incident_ref text not null unique,
  title text not null,
  category text not null,
  urgency text not null check (urgency in ('Low', 'Medium', 'High', 'Critical')) default 'High',
  status text not null check (status in ('Open', 'Triaged', 'In Progress', 'Resolved')) default 'Open',
  reporter_id uuid not null references public.profiles(id),
  reporter_name text not null,
  business_unit_id text not null references public.business_units(id),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_name text not null,
  actor_role text not null,
  event_type text not null,
  target text not null,
  outcome text not null check (outcome in ('Allowed', 'Blocked', 'Verified')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. Helper Functions for RLS (SECURITY DEFINER, safe search_path)
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.role_code
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_sbu()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select business_unit_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_active_employee()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and employment_status = 'active'
  );
$$;

-- Auto-create profile when a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'user'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
