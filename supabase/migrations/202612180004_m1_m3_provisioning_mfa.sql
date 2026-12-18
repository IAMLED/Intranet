-- ============================================================================
-- Milestone 1–3 Completion: Forced Password Change, MFA & Announcement Publishing
-- ============================================================================

alter table public.profiles
  add column if not exists must_change_password boolean not null default true;

-- Allow authorised communicators to publish & update announcements
create policy "Authorised communicators insert announcements"
  on public.announcements for insert to authenticated
  with check (
    public.is_active_employee()
    and public.current_user_role() in (
      'super_admin',
      'group_executive',
      'sbu_admin',
      'dept_admin',
      'hr_admin'
    )
  );

create policy "Authorised communicators update announcements"
  on public.announcements for update to authenticated
  using (
    public.is_active_employee()
    and public.current_user_role() in (
      'super_admin',
      'group_executive',
      'sbu_admin',
      'dept_admin',
      'hr_admin'
    )
  );
