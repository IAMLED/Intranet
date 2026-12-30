-- ============================================================================
-- Milestone 4: Document Review, Update, Versioning & Access Event RLS Policies
-- ============================================================================

-- Allow authorised reviewers and document owners to update document lifecycle/metadata
create policy "Authorised users update documents"
  on public.documents for update to authenticated
  using (
    public.is_active_employee()
    and (
      owner_user_id = auth.uid()
      or public.current_user_role() in (
        'super_admin',
        'group_executive',
        'sbu_admin',
        'dept_admin',
        'hr_admin'
      )
    )
  )
  with check (
    public.is_active_employee()
    and (
      owner_user_id = auth.uid()
      or public.current_user_role() in (
        'super_admin',
        'group_executive',
        'sbu_admin',
        'dept_admin',
        'hr_admin'
      )
    )
  );

-- Document reviews: readable if parent document is readable; insertable by authorised reviewers
create policy "Read document_reviews for accessible documents"
  on public.document_reviews for select to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_reviews.document_id
    )
  );

create policy "Authorised reviewers insert document_reviews"
  on public.document_reviews for insert to authenticated
  with check (
    public.is_active_employee()
    and reviewer_id = auth.uid()
    and public.current_user_role() in (
      'super_admin',
      'group_executive',
      'sbu_admin',
      'dept_admin',
      'hr_admin',
      'manager_approver'
    )
  );

-- Allow admins and document owners to read access events
create policy "Admins and owners read document_access_events"
  on public.document_access_events for select to authenticated
  using (
    actor_id = auth.uid()
    or public.current_user_role() in ('super_admin', 'group_executive', 'sbu_admin')
  );
