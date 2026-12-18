// Supabase Edge Function: admin-create-user
// Provisions a new corporate employee account with a temporary password and
// sets must_change_password = true so they must change password & enroll MFA on first login.
// Deploy with: supabase functions deploy admin-create-user

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server environment not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const jwt = authHeader.replace('Bearer ', '');
    const {
      data: { user: caller },
      error: callerErr,
    } = await supabaseAdmin.auth.getUser(jwt);

    if (callerErr || !caller) {
      return new Response(JSON.stringify({ error: 'Unauthorised' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: callerProfile } = await supabaseAdmin
      .from('profiles')
      .select('role, business_unit_id, full_name')
      .eq('id', caller.id)
      .single();

    if (!callerProfile || !['super_admin', 'sbu_admin'].includes(callerProfile.role)) {
      return new Response(JSON.stringify({ error: 'Insufficient privileges' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { email, fullName, tempPassword, role, businessUnitId, department, jobTitle } = body;

    if (!email || !fullName || !tempPassword) {
      return new Response(
        JSON.stringify({ error: 'email, fullName, and tempPassword are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SBU Admins can only provision within their own SBU and cannot create super_admins
    const targetSbu =
      callerProfile.role === 'sbu_admin' ? callerProfile.business_unit_id : businessUnitId || 'group';
    const targetRole =
      callerProfile.role === 'sbu_admin' && role === 'super_admin'
        ? 'standard_employee'
        : role || 'standard_employee';

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (createErr || !created.user) {
      return new Response(JSON.stringify({ error: createErr?.message || 'Failed to create user' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await supabaseAdmin
      .from('profiles')
      .update({
        full_name: fullName,
        role: targetRole,
        business_unit_id: targetSbu,
        department: department || 'Operations',
        job_title: jobTitle || 'Employee',
        must_change_password: true,
        employment_status: 'active',
      })
      .eq('id', created.user.id);

    await supabaseAdmin.from('audit_logs').insert({
      actor_id: caller.id,
      actor_name: callerProfile.full_name,
      actor_role: callerProfile.role,
      event_type: 'ROLE_ASSIGNMENT_CHANGE',
      target: `Provisioned ${email} as ${targetRole} (${targetSbu})`,
      outcome: 'Allowed',
    });

    return new Response(JSON.stringify({ userId: created.user.id, email }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
