-- ============================================================================
-- OCI Group Digital Workplace — Initial Seed Data (6 SBUs & Group Departments)
-- ============================================================================

insert into public.business_units (id, code, name, sector) values
  ('group', 'GRP', 'OCI Group HQ', 'Group Shared Services'),
  ('sbu-1', 'OCEAN', 'Oceanklass Solutions Limited', 'Marine & Logistics Solutions'),
  ('sbu-2', 'TRAVELS', 'OCI Travels & Tourism', 'Travel & Tourism'),
  ('sbu-3', 'HOMES', 'OCI Homes & Properties', 'Real Estate & Properties'),
  ('sbu-4', 'TIMPHER-INT', 'Timpher International Services', 'International Services'),
  ('sbu-5', 'TIMPHER-AGRO', 'Timpher Agro Allied & Farm', 'Agro-Allied & Farming'),
  ('sbu-6', 'IMPERIAL', 'Imperial Hospitality & Ferry Services', 'Hospitality & Ferry Services')
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  sector = excluded.sector;

insert into public.departments (name, business_unit_id) values
  ('Administration and Procurement', 'group'),
  ('Human Resources', 'group'),
  ('Strategic Management', 'group'),
  ('Finance', 'group'),
  ('Operations', 'sbu-1'),
  ('Operations', 'sbu-2'),
  ('Operations', 'sbu-3'),
  ('Operations', 'sbu-4'),
  ('Operations', 'sbu-5'),
  ('Operations', 'sbu-6')
on conflict (name, business_unit_id) do nothing;

insert into public.announcements (title, summary, body, priority, target_scope, author_name, requires_acknowledgement, attachment_name) values
  (
    'OCI Group Digital Workplace Pilot & Supabase Document Governance',
    'All approved policies, SOPs, and templates are now hosted in private Supabase Storage buckets with role-scoped access.',
    'Effective immediately, employees across all six business units should access official Group policies and SBU operational templates exclusively through the Document Centre. Public links are disabled by policy.',
    'mandatory',
    'All Employees',
    'Strategic Management',
    true,
    'OCI-Digital-Workplace-Acceptable-Use-v1.pdf'
  ),
  (
    'Q1 2027 Budget & RAMS Procurement Cutoff Schedule',
    'All capital expenditure requests must be submitted through OCI RAMS before 22 December.',
    'Department heads and SBU leads should ensure pending procurement approvals are routed via RAMS to avoid year-end processing delays.',
    'urgent',
    'Finance & Managers',
    'Finance',
    false,
    null
  )
on conflict do nothing;

insert into public.training_resources (title, topic, mandatory, target_scope, duration_label) values
  ('Information Security & Phishing Awareness 2027', 'Security & Compliance', true, 'All Employees', '25 mins'),
  ('Document Classification & Private Storage Handling', 'Data Governance', true, 'All Employees', '20 mins'),
  ('Zoho Sign & RAMS Workflow Best Practices', 'Operations', false, 'Managers & Admins', '30 mins')
on conflict do nothing;

insert into public.events (title, scope, event_date, time_label, location, mode, organiser, capacity) values
  ('OCI Group Year-End Town Hall & 2027 Strategy Outlook', 'All Employees', '2026-12-21', '10:00 – 11:30 WAT', 'Lagos HQ Auditorium / Live Stream', 'Hybrid', 'Strategic Management', 250),
  ('Digital Workplace Pilot Feedback & Q&A Clinic', 'Pilot Champions & Admins', '2026-12-23', '14:00 – 15:00 WAT', 'Online Meeting', 'Online', 'Administration and Procurement', 50)
on conflict do nothing;

insert into public.recognition_items (recipient_name, recipient_sbu, nominated_by, badge, message) values
  ('Ibrahim Musa', 'Administration and Procurement', 'Tunde Bakare', 'Rapid Responder', 'Resolved Oceanklass Solutions Limited field connectivity issues over the weekend with zero downtime for Monday morning dispatch.'),
  ('Ngozi Eze', 'OCI Travels & Tourism', 'Strategic Management', 'Operational Excellence', 'Standardised the OCI Travels & Tourism booking and dispatch manual ahead of the Q4 peak travel window.')
on conflict do nothing;
