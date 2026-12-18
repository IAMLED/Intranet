-- ============================================================================
-- OCI Group Digital Workplace — Row Level Security & Private Storage (PRD v1.1)
-- ============================================================================

-- Enable RLS on all tables
alter table public.business_units enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.user_role_assignments enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_acknowledgements enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.training_resources enable row level security;
alter table public.training_completions enable row level security;
alter table public.recognition_items enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.document_reviews enable row level security;
alter table public.document_access_events enable row level security;
alter table public.signing_transactions enable row level security;
alter table public.signing_artifacts enable row level security;
alter table public.rams_references enable row level security;
alter table public.integration_events enable row level security;
alter table public.self_service_requests enable row level security;
alter table public.service_tickets enable row level security;
alter table public.security_incidents enable row level security;
alter table public.audit_logs enable row level security;

-- ----------------------------------------------------------------------------
-- 1. Organisation & Profiles
-- ----------------------------------------------------------------------------
create policy "Authenticated active users read business_units"
  on public.business_units for select to authenticated
  using (public.is_active_employee());

create policy "Super admin manages business_units"
  on public.business_units for all to authenticated
  using (public.current_user_role() = 'super_admin')
  with check (public.current_user_role() = 'super_admin');

create policy "Authenticated active users read departments"
  on public.departments for select to authenticated
  using (public.is_active_employee());

create policy "Authenticated active users view directory profiles"
  on public.profiles for select to authenticated
  using (public.is_active_employee() or id = auth.uid());

create policy "Users update own basic profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Admins manage profiles"
  on public.profiles for all to authenticated
  using (public.current_user_role() in ('super_admin', 'hr_admin', 'sbu_admin'))
  with check (public.current_user_role() in ('super_admin', 'hr_admin', 'sbu_admin'));

create policy "Admins view role assignments"
  on public.user_role_assignments for select to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('super_admin', 'sbu_admin', 'group_executive')
  );

-- ----------------------------------------------------------------------------
-- 2. Announcements, Events, Training & Recognition
-- ----------------------------------------------------------------------------
create policy "Employees read targeted announcements"
  on public.announcements for select to authenticated
  using (
    public.is_active_employee()
    and is_archived = false
    and (
      target_business_unit_id is null
      or target_business_unit_id = public.current_user_sbu()
      or public.current_user_role() in ('super_admin', 'group_executive')
    )
  );

create policy "Users manage own acknowledgements"
  on public.announcement_acknowledgements for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Employees read events"
  on public.events for select to authenticated
  using (
    public.is_active_employee()
    and (
      business_unit_id is null
      or business_unit_id = public.current_user_sbu()
      or public.current_user_role() in ('super_admin', 'group_executive')
    )
  );

create policy "Users manage own event registrations"
  on public.event_registrations for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Employees read training resources"
  on public.training_resources for select to authenticated
  using (public.is_active_employee());

create policy "Users manage own training completions"
  on public.training_completions for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Employees read approved recognition"
  on public.recognition_items for select to authenticated
  using (public.is_active_employee() and is_approved = true);

-- ----------------------------------------------------------------------------
-- 3. Documents & Versions (Strict Classification + SBU + HR Isolation)
-- ----------------------------------------------------------------------------
create policy "Permission-scoped document read"
  on public.documents for select to authenticated
  using (
    public.is_active_employee()
    and (
      (classification = 'Group-Wide' and workflow_status in ('published', 'approved'))
      or (
        classification = 'SBU-Restricted'
        and (
          business_unit_id = public.current_user_sbu()
          or public.current_user_role() in ('super_admin', 'group_executive')
        )
      )
      or (
        classification = 'Confidential HR'
        and public.current_user_role() in ('hr_admin', 'super_admin')
      )
      or (
        classification = 'Signed Record'
        and (
          business_unit_id = public.current_user_sbu()
          or public.current_user_role() in ('super_admin', 'group_executive')
        )
      )
      or owner_user_id = auth.uid()
    )
  );

create policy "Authorised users insert documents"
  on public.documents for insert to authenticated
  with check (
    public.is_active_employee()
    and owner_user_id = auth.uid()
  );

create policy "Permission-scoped document_versions read"
  on public.document_versions for select to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_versions.document_id
    )
  );

create policy "Authorised users insert document_versions"
  on public.document_versions for insert to authenticated
  with check (
    public.is_active_employee()
    and uploaded_by = auth.uid()
  );

create policy "Log document access events"
  on public.document_access_events for insert to authenticated
  with check (public.is_active_employee() and actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Zoho Sign & RAMS
-- ----------------------------------------------------------------------------
create policy "SBU-scoped signing_transactions read"
  on public.signing_transactions for select to authenticated
  using (
    public.is_active_employee()
    and (
      initiator_id = auth.uid()
      or business_unit_id = public.current_user_sbu()
      or public.current_user_role() in ('super_admin', 'group_executive')
    )
  );

create policy "Authorised users initiate signing_transactions"
  on public.signing_transactions for insert to authenticated
  with check (public.is_active_employee() and initiator_id = auth.uid());

create policy "SBU-scoped rams_references read"
  on public.rams_references for select to authenticated
  using (
    public.is_active_employee()
    and (
      requester_id = auth.uid()
      or business_unit_id = public.current_user_sbu()
      or public.current_user_role() in ('super_admin', 'group_executive')
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Self-Service, IT Desk, Security Incidents & Append-Only Audit Logs
-- ----------------------------------------------------------------------------
create policy "HR self-service isolation"
  on public.self_service_requests for select to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('hr_admin', 'super_admin')
  );

create policy "Employees submit own self-service"
  on public.self_service_requests for insert to authenticated
  with check (public.is_active_employee() and user_id = auth.uid());

create policy "IT service tickets read"
  on public.service_tickets for select to authenticated
  using (
    requester_id = auth.uid()
    or public.current_user_role() in ('it_agent', 'super_admin', 'sbu_admin')
  );

create policy "Employees create IT tickets"
  on public.service_tickets for insert to authenticated
  with check (public.is_active_employee() and requester_id = auth.uid());

create policy "Restricted security incidents read"
  on public.security_incidents for select to authenticated
  using (
    reporter_id = auth.uid()
    or public.current_user_role() in ('super_admin', 'group_executive')
  );

create policy "Employees report security incidents"
  on public.security_incidents for insert to authenticated
  with check (public.is_active_employee() and reporter_id = auth.uid());

create policy "Admins read audit logs"
  on public.audit_logs for select to authenticated
  using (public.current_user_role() in ('super_admin', 'group_executive', 'sbu_admin'));

create policy "Authenticated users append audit logs"
  on public.audit_logs for insert to authenticated
  with check (public.is_active_employee() and actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. Private Supabase Storage Buckets (PRD Section 6.1 & 6.3)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('group-documents', 'group-documents', false),
  ('sbu-documents', 'sbu-documents', false),
  ('hr-confidential', 'hr-confidential', false),
  ('signed-documents', 'signed-documents', false),
  ('training-resources', 'training-resources', false),
  ('temporary-uploads', 'temporary-uploads', false)
on conflict (id) do update set public = false;

-- Storage RLS on storage.objects
create policy "Read group-documents for active employees"
  on storage.objects for select to authenticated
  using (bucket_id = 'group-documents' and public.is_active_employee());

create policy "Read sbu-documents within SBU scope"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'sbu-documents'
    and public.is_active_employee()
    and (
      (storage.foldername(name))[1] = public.current_user_sbu()
      or public.current_user_role() in ('super_admin', 'group_executive')
    )
  );

create policy "Read hr-confidential for HR/Super Admin only"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'hr-confidential'
    and public.current_user_role() in ('hr_admin', 'super_admin')
  );

create policy "Read signed-documents for authorised roles"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'signed-documents'
    and public.is_active_employee()
    and public.current_user_role() in ('super_admin', 'group_executive', 'sbu_admin', 'manager_approver')
  );

create policy "Read training-resources for active employees"
  on storage.objects for select to authenticated
  using (bucket_id = 'training-resources' and public.is_active_employee());

create policy "Upload to temporary-uploads quarantine only"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'temporary-uploads'
    and public.is_active_employee()
  );
