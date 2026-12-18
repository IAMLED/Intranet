-- ============================================================================
-- Provision Super Administrator: Emmanuel Lebura
-- Run this in Supabase Dashboard -> SQL Editor AFTER applying 202612180004.
-- Temporary password below: ChangeMe@OCI2026! (forced change on first login)
-- ============================================================================

do $$
declare
  v_user_id uuid := gen_random_uuid();
  v_email text := 'emmanuellebura.d@ocitravels.com';
  v_temp_password text := 'ChangeMe@OCI2026!';
begin
  if not exists (select 1 from auth.users where email = v_email) then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_temp_password, gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Emmanuel Lebura"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email),
      'email',
      v_user_id::text,
      now(),
      now(),
      now()
    );
  else
    select id into v_user_id from auth.users where email = v_email;
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    job_title,
    role,
    business_unit_id,
    department,
    employment_status,
    must_change_password,
    mfa_verified
  ) values (
    v_user_id,
    v_email,
    'Emmanuel Lebura',
    'Super Administrator',
    'super_admin',
    'group',
    'Strategic Management',
    'active',
    true,
    false
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    role = 'super_admin',
    employment_status = 'active',
    must_change_password = true;
end $$;
