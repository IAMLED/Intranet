// Supabase Edge Function: promote-document
// Validates an uploaded file in `temporary-uploads`, checks file signature/size,
// marks scan_status, copies to target private bucket, and cleans up quarantine.
// Deploy via Supabase Dashboard -> Edge Functions -> Name: promote-document

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB limit
const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'docx',
  'doc',
  'xlsx',
  'xls',
  'pptx',
  'txt',
  'csv',
  'png',
  'jpg',
  'jpeg',
]);

function hasValidMagicBytes(ext: string, bytes: Uint8Array): boolean {
  if (bytes.length < 4) return ext === 'txt' || ext === 'csv';
  if (ext === 'pdf') {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  }
  if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') {
    return bytes[0] === 0x50 && bytes[1] === 0x4b; // PK zip container
  }
  if (ext === 'png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (ext === 'jpg' || ext === 'jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const jwt = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error: authErr,
    } = await supabaseAdmin.auth.getUser(jwt);

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorised' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('full_name, role, business_unit_id, employment_status')
      .eq('id', user.id)
      .single();

    if (!profile || profile.employment_status !== 'active') {
      return new Response(JSON.stringify({ error: 'Account inactive' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { documentId, versionId, tempPath, targetBucket, targetPath, originalFilename } =
      await req.json();

    if (!documentId || !versionId || !tempPath || !targetBucket || !targetPath || !originalFilename) {
      return new Response(JSON.stringify({ error: 'Missing required promotion fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ext = String(originalFilename).split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      await supabaseAdmin
        .from('document_versions')
        .update({ scan_status: 'quarantined', scan_completed_at: new Date().toISOString() })
        .eq('id', versionId);

      return new Response(JSON.stringify({ error: `Disallowed file extension: .${ext}` }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Download from temporary-uploads to inspect size & magic bytes
    const { data: blobData, error: dlErr } = await supabaseAdmin.storage
      .from('temporary-uploads')
      .download(tempPath);

    if (dlErr || !blobData) {
      return new Response(JSON.stringify({ error: dlErr?.message || 'Staged file not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const buffer = new Uint8Array(await blobData.arrayBuffer());
    if (buffer.byteLength > MAX_BYTES || !hasValidMagicBytes(ext, buffer)) {
      await supabaseAdmin
        .from('document_versions')
        .update({ scan_status: 'quarantined', scan_completed_at: new Date().toISOString() })
        .eq('id', versionId);

      return new Response(
        JSON.stringify({
          error: 'File failed size or signature validation and has been quarantined.',
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Upload validated file to target private bucket
    const { error: uploadErr } = await supabaseAdmin.storage
      .from(targetBucket)
      .upload(targetPath, buffer, {
        contentType: blobData.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadErr) {
      return new Response(JSON.stringify({ error: uploadErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Remove temporary staged file
    await supabaseAdmin.storage.from('temporary-uploads').remove([tempPath]);

    const nowIso = new Date().toISOString();
    await supabaseAdmin
      .from('document_versions')
      .update({
        bucket_id: targetBucket,
        object_path: targetPath,
        scan_status: 'clean',
        scan_completed_at: nowIso,
      })
      .eq('id', versionId);

    const autoPublish = ['super_admin', 'group_executive', 'sbu_admin', 'hr_admin'].includes(
      profile.role
    );
    await supabaseAdmin
      .from('documents')
      .update({
        current_version_id: versionId,
        workflow_status: autoPublish ? 'published' : 'submitted_for_review',
        effective_at: autoPublish ? nowIso.slice(0, 10) : null,
        updated_at: nowIso,
      })
      .eq('id', documentId);

    await supabaseAdmin.from('audit_logs').insert({
      actor_id: user.id,
      actor_name: profile.full_name,
      actor_role: profile.role,
      event_type: 'DOCUMENT_PROMOTED',
      target: `${targetBucket}/${targetPath}`,
      outcome: 'Verified',
    });

    return new Response(
      JSON.stringify({
        status: 'clean',
        bucket: targetBucket,
        objectPath: targetPath,
        workflowStatus: autoPublish ? 'published' : 'submitted_for_review',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
