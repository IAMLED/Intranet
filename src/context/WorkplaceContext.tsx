import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  BUSINESS_UNITS,
  DEMO_PERSONAS,
  DIRECTORY_EMPLOYEES,
  GROUP_DEPARTMENTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_DOCUMENTS,
  INITIAL_EVENTS,
  INITIAL_IDEAS,
  INITIAL_RAMS_REQUESTS,
  INITIAL_RECOGNITION,
  INITIAL_SELF_SERVICE,
  INITIAL_SIGNING_TRANSACTIONS,
  INITIAL_TICKETS,
  INITIAL_TRACKER_ITEMS,
} from '../data/mockWorkplaceData';
import type {
  Announcement,
  AuditLogEntry,
  BusinessUnit,
  BusinessUnitId,
  DocumentReviewEntry,
  DocumentVersionEntry,
  EmployeeDirectoryEntry,
  IdeaEntry,
  IdeaStatus,
  RamsRequest,
  RecognitionItem,
  RoleCode,
  SelfServiceRequest,
  ServiceTicket,
  SigningTransaction,
  StrategyTrackerItem,
  UserProfile,
  WorkplaceDocument,
  WorkplaceEvent,
} from '../types/workplace';
import { ROLE_META } from '../lib/rbac';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface ProvisionUserInput {
  email: string;
  fullName: string;
  tempPassword: string;
  role: RoleCode;
  businessUnitId: BusinessUnitId;
  department: string;
  jobTitle: string;
}

export interface PublishAnnouncementInput {
  title: string;
  summary: string;
  body: string;
  priority: Announcement['priority'];
  targetScope: string;
  requiresAcknowledgement: boolean;
}

export interface UploadDocumentInput {
  file: File | null;
  title: string;
  category: string;
  documentType: WorkplaceDocument['documentType'];
  classification: WorkplaceDocument['classification'];
}

interface WorkplaceContextValue {
  isAuthenticated: boolean;
  authMode: 'supabase' | 'demo';
  supabaseConnected: boolean;
  mfaRequiredPending: boolean;
  loginWithSupabase: (email: string, password: string) => Promise<string | null>;
  completePasswordChange: (newPassword: string) => Promise<string | null>;
  completeMfaVerification: () => Promise<void>;
  loginAsDemo: (personaId?: string) => void;
  logout: () => Promise<void>;
  currentUser: UserProfile;
  businessUnits: BusinessUnit[];
  groupDepartments: string[];
  directoryEmployees: EmployeeDirectoryEntry[];
  adminProfiles: UserProfile[];
  provisionUser: (input: ProvisionUserInput) => Promise<string | null>;
  updateUserProfileRole: (
    userId: string,
    role: RoleCode,
    businessUnitId: BusinessUnitId,
    employmentStatus: UserProfile['employmentStatus']
  ) => Promise<string | null>;
  switchPersona: (personaId: string) => void;
  switchRoleAndSbu: (role: RoleCode, sbu: BusinessUnitId) => void;
  announcements: Announcement[];
  publishAnnouncement: (input: PublishAnnouncementInput) => Promise<string | null>;
  acknowledgeAnnouncement: (id: string) => Promise<void>;
  documents: WorkplaceDocument[];
  uploadDocumentFile: (input: UploadDocumentInput) => Promise<string | null>;
  uploadNewVersion: (doc: WorkplaceDocument, file: File) => Promise<string | null>;
  reviewDocument: (
    doc: WorkplaceDocument,
    decision: DocumentReviewEntry['decision'],
    comments: string
  ) => Promise<string | null>;
  getSignedDocumentUrl: (doc: WorkplaceDocument) => Promise<string | null>;
  signingTransactions: SigningTransaction[];
  initiateSigning: (title: string, sourceDoc: string, signerName: string) => Promise<void>;
  ramsRequests: RamsRequest[];
  tickets: ServiceTicket[];
  createTicket: (
    ticket: Omit<
      ServiceTicket,
      'id' | 'ticketRef' | 'status' | 'createdAt' | 'requester' | 'businessUnitId'
    >
  ) => Promise<void>;
  selfServiceRequests: SelfServiceRequest[];
  submitSelfService: (
    formType: SelfServiceRequest['formType'],
    summary: string
  ) => Promise<void>;
  events: WorkplaceEvent[];
  toggleEventRegistration: (eventId: string) => Promise<void>;
  recognition: RecognitionItem[];
  applaudRecognition: (id: string) => Promise<void>;
  ideas: IdeaEntry[];
  submitIdea: (input: {
    title: string;
    description: string;
    category: string;
    scope: 'sbu' | 'group';
  }) => Promise<string | null>;
  updateIdeaStatus: (
    ideaId: string,
    status: IdeaStatus,
    validatorNotes: string
  ) => Promise<string | null>;
  upvoteIdea: (ideaId: string) => Promise<void>;
  trackerItems: StrategyTrackerItem[];
  addTrackerItem: (
    item: Omit<StrategyTrackerItem, 'id'>
  ) => Promise<string | null>;
  updateTrackerDates: (
    itemId: string,
    actualStartDate: string,
    actualEndDate: string,
    staffRemarks: string,
    supervisorRemarks: string
  ) => Promise<string | null>;
  toggleStrategicLead: (userId: string, isLead: boolean) => Promise<void>;
  auditLogs: AuditLogEntry[];
  addAuditLog: (
    eventType: AuditLogEntry['eventType'],
    target: string,
    outcome: AuditLogEntry['outcome']
  ) => Promise<void>;
}

const WorkplaceContext = createContext<WorkplaceContextValue | null>(null);

export const WorkplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<'supabase' | 'demo'>('demo');
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [mfaRequiredPending, setMfaRequiredPending] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEMO_PERSONAS[0]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>(BUSINESS_UNITS);
  const [groupDepartments, setGroupDepartments] = useState<string[]>(GROUP_DEPARTMENTS);
  const [directoryEmployees, setDirectoryEmployees] =
    useState<EmployeeDirectoryEntry[]>(DIRECTORY_EMPLOYEES);
  const [adminProfiles, setAdminProfiles] = useState<UserProfile[]>(DEMO_PERSONAS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [documents, setDocuments] = useState<WorkplaceDocument[]>(INITIAL_DOCUMENTS);
  const [signingTransactions, setSigningTransactions] = useState<SigningTransaction[]>(
    INITIAL_SIGNING_TRANSACTIONS
  );
  const [ramsRequests, setRamsRequests] = useState<RamsRequest[]>(INITIAL_RAMS_REQUESTS);
  const [tickets, setTickets] = useState<ServiceTicket[]>(INITIAL_TICKETS);
  const [selfServiceRequests, setSelfServiceRequests] =
    useState<SelfServiceRequest[]>(INITIAL_SELF_SERVICE);
  const [events, setEvents] = useState<WorkplaceEvent[]>(INITIAL_EVENTS);
  const [recognition, setRecognition] = useState<RecognitionItem[]>(INITIAL_RECOGNITION);
  const [ideas, setIdeas] = useState<IdeaEntry[]>(INITIAL_IDEAS);
  const [trackerItems, setTrackerItems] = useState<StrategyTrackerItem[]>(INITIAL_TRACKER_ITEMS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const loadLiveSupabaseData = async (userId: string, email: string) => {
    if (!supabase) return;

    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!profileErr && profile) {
      setSupabaseConnected(true);
      const initials = (profile.full_name as string)
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const role = profile.role as RoleCode;
      setCurrentUser({
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email || email,
        jobTitle: profile.job_title || 'Employee',
        role,
        roleLabel: ROLE_META[role]?.label ?? 'Standard Employee',
        businessUnitId: profile.business_unit_id as BusinessUnitId,
        department: profile.department || 'General',
        mfaEnabled: Boolean(profile.mfa_verified),
        isStrategicLead: Boolean(profile.is_strategic_lead),
        mustChangePassword: Boolean(profile.must_change_password),
        employmentStatus: profile.employment_status,
        avatarInitials: initials || 'OC',
      });

      // Check MFA AAL2 requirement for privileged roles
      if (ROLE_META[role]?.requiresMfa) {
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal && aal.currentLevel !== 'aal2') {
          setMfaRequiredPending(true);
        } else {
          setMfaRequiredPending(false);
        }
      } else {
        setMfaRequiredPending(false);
      }
    }

    const [buRes, deptRes, profilesRes, annRes, docRes, verRes, evtRes, recRes, auditRes] =
      await Promise.all([
        supabase.from('business_units').select('*').eq('is_active', true).order('id'),
        supabase.from('departments').select('*').eq('business_unit_id', 'group').order('name'),
        supabase.from('profiles').select('*').order('full_name'),
        supabase.from('announcements').select('*').order('published_at', { ascending: false }),
        supabase.from('documents').select('*').order('updated_at', { ascending: false }),
        supabase.from('document_versions').select('*').order('created_at', { ascending: false }),
        supabase.from('events').select('*').order('event_date', { ascending: true }),
        supabase.from('recognition_items').select('*').order('published_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
      ]);

    if (buRes.data && buRes.data.length > 0) {
      setBusinessUnits(
        buRes.data.map((b) => ({
          id: b.id as BusinessUnitId,
          code: b.code,
          name: b.name,
          sector: b.sector,
        }))
      );
    }

    if (deptRes.data && deptRes.data.length > 0) {
      setGroupDepartments(deptRes.data.map((d) => d.name as string));
    }

    if (profilesRes.data && profilesRes.data.length > 0) {
      const profileNameMap = new Map<string, string>(
        profilesRes.data.map((p) => [p.id as string, p.full_name as string])
      );
      setDirectoryEmployees(
        profilesRes.data
          .filter((p) => p.employment_status === 'active')
          .map((p) => ({
            id: p.id,
            fullName: p.full_name,
            jobTitle: p.job_title || 'Employee',
            businessUnitId: p.business_unit_id as BusinessUnitId,
            department: p.department || 'General',
            email: p.email,
            workPhone: p.work_phone || 'Not listed',
            location: p.location || 'OCI Group',
            managerId: p.manager_id ?? undefined,
            managerName: p.manager_id ? profileNameMap.get(p.manager_id) : undefined,
            initials: (p.full_name as string)
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase(),
          }))
      );
      setAdminProfiles(
        profilesRes.data.map((p) => ({
          id: p.id,
          fullName: p.full_name,
          email: p.email,
          jobTitle: p.job_title || 'Employee',
          role: p.role as RoleCode,
          roleLabel: ROLE_META[p.role as RoleCode]?.label ?? 'Standard Employee',
          businessUnitId: p.business_unit_id as BusinessUnitId,
          department: p.department || 'General',
          mfaEnabled: Boolean(p.mfa_verified),
          isStrategicLead: Boolean(p.is_strategic_lead),
          mustChangePassword: Boolean(p.must_change_password),
          employmentStatus: p.employment_status,
          avatarInitials: (p.full_name as string)
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
        }))
      );
    }

    if (annRes.data && annRes.data.length > 0) {
      setAnnouncements(
        annRes.data.map((a) => ({
          id: a.id,
          title: a.title,
          summary: a.summary,
          body: a.body,
          priority: a.priority,
          targetScope: a.target_scope,
          author: a.author_name,
          publishedAt: String(a.published_at).slice(0, 16).replace('T', ' '),
          expiresAt: a.expires_at ? String(a.expires_at).slice(0, 10) : 'Ongoing',
          requiresAcknowledgement: a.requires_acknowledgement,
          acknowledged: false,
          attachmentName: a.attachment_name ?? undefined,
        }))
      );
    }

    if (docRes.data && docRes.data.length > 0) {
      const versionsByDoc = new Map<string, DocumentVersionEntry[]>();
      (verRes.data ?? []).forEach((v) => {
        const list = versionsByDoc.get(v.document_id as string) ?? [];
        list.push({
          id: v.id as string,
          documentId: v.document_id as string,
          versionNumber: v.version_number as string,
          bucket: v.bucket_id as WorkplaceDocument['bucket'],
          objectPath: v.object_path as string,
          originalFilename: v.original_filename as string,
          sizeBytes: v.size_bytes ?? undefined,
          checksumSha256: v.checksum_sha256 ?? undefined,
          scanStatus: v.scan_status as WorkplaceDocument['scanStatus'],
          createdAt: String(v.created_at).slice(0, 16).replace('T', ' '),
        });
        versionsByDoc.set(v.document_id as string, list);
      });

      setDocuments(
        docRes.data.map((d) => {
          const versions = versionsByDoc.get(d.id as string) ?? [];
          const currentVer =
            versions.find((v) => v.id === d.current_version_id) ?? versions[0];
          const sizeBytes = currentVer?.sizeBytes ?? 0;
          const sizeLabel =
            sizeBytes > 1024 * 1024
              ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
              : sizeBytes > 0
                ? `${Math.max(1, Math.round(sizeBytes / 1024))} KB`
                : '—';

          return {
            id: d.id as string,
            title: d.title as string,
            documentType: d.document_type as WorkplaceDocument['documentType'],
            category: d.category as string,
            classification: d.classification as WorkplaceDocument['classification'],
            businessUnitId: d.business_unit_id as BusinessUnitId,
            bucket: currentVer?.bucket ?? 'temporary-uploads',
            objectPath: currentVer?.objectPath ?? '',
            currentVersion: d.current_version as string,
            currentVersionId: (d.current_version_id as string) ?? undefined,
            status: d.workflow_status as WorkplaceDocument['status'],
            scanStatus: currentVer?.scanStatus ?? 'pending_scan',
            ownerName: d.owner_name as string,
            effectiveDate: d.effective_at ? String(d.effective_at) : 'Pending Review',
            reviewDueDate: d.review_due_at ? String(d.review_due_at) : '2027-12-31',
            sizeLabel,
            versions,
          };
        })
      );
    }

    if (evtRes.data && evtRes.data.length > 0) {
      setEvents(
        evtRes.data.map((e) => ({
          id: e.id,
          title: e.title,
          scope: e.scope,
          date: e.event_date,
          time: e.time_label,
          location: e.location,
          mode: e.mode,
          organiser: e.organiser,
          registeredCount: 0,
          capacity: e.capacity,
          registered: false,
        }))
      );
    }

    if (recRes.data && recRes.data.length > 0) {
      setRecognition(
        recRes.data.map((r) => ({
          id: r.id,
          recipient: r.recipient_name,
          recipientSbu: r.recipient_sbu,
          nominatedBy: r.nominated_by,
          badge: r.badge,
          message: r.message,
          publishedAt: r.published_at,
          applauseCount: r.applause_count,
        }))
      );
    }

    if (auditRes.data && auditRes.data.length > 0) {
      setAuditLogs(
        auditRes.data.map((l) => ({
          id: l.id,
          timestamp: String(l.created_at).slice(0, 19).replace('T', ' '),
          actor: l.actor_name,
          role: l.actor_role,
          eventType: l.event_type,
          target: l.target,
          outcome: l.outcome,
        }))
      );
    }

    const [ramsRes, ideasRes, trkRes] = await Promise.all([
      supabase.from('rams_references').select('*'),
      supabase.from('ideas').select('*').order('created_at', { ascending: false }),
      supabase.from('strategy_tracker_items').select('*').order('initiative_no', { ascending: true }),
    ]);

    if (ramsRes.data && ramsRes.data.length > 0) {
      setRamsRequests(
        ramsRes.data.map((r) => ({
          id: r.id,
          ramsRef: r.rams_ref,
          title: r.title,
          category: r.category,
          requester: r.requester_name,
          businessUnitId: r.business_unit_id,
          currentApprover: r.current_approver,
          nextAction: r.next_action,
          status: r.status,
          updatedAt: String(r.updated_at).slice(0, 16).replace('T', ' '),
          deepLink: r.deep_link,
        }))
      );
    }

    if (ideasRes.data && ideasRes.data.length > 0) {
      setIdeas(
        ideasRes.data.map((i) => ({
          id: i.id,
          title: i.title,
          description: i.description,
          category: i.category,
          scope: i.scope,
          businessUnitId: i.business_unit_id as BusinessUnitId,
          authorName: i.author_name,
          status: i.status as IdeaStatus,
          validatorNotes: i.validator_notes ?? undefined,
          upvotes: i.upvotes,
          createdAt: String(i.created_at).slice(0, 10),
        }))
      );
    }

    if (trkRes.data && trkRes.data.length > 0) {
      setTrackerItems(
        trkRes.data.map((t) => ({
          id: t.id,
          businessUnitId: t.business_unit_id as BusinessUnitId,
          unitLabel: t.unit_label,
          initiativeNo: t.initiative_no,
          initiativeTitle: t.initiative_title,
          subInitiativeNo: t.sub_initiative_no ?? undefined,
          subInitiativeTitle: t.sub_initiative_title ?? undefined,
          activityNo: t.activity_no ?? undefined,
          activityTitle: t.activity_title ?? undefined,
          subActivityNo: t.sub_activity_no ?? undefined,
          subActivityTitle: t.sub_activity_title ?? undefined,
          responsibleUnit: t.responsible_unit ?? undefined,
          responsiblePosition: t.responsible_position ?? undefined,
          responsibleName: t.responsible_name ?? undefined,
          plannedStartDate: t.planned_start_date ?? '',
          plannedEndDate: t.planned_end_date ?? '',
          actualStartDate: t.actual_start_date ?? undefined,
          actualEndDate: t.actual_end_date ?? undefined,
          staffRemarks: t.staff_remarks ?? undefined,
          supervisorRemarks: t.supervisor_remarks ?? undefined,
          notes: t.notes ?? undefined,
        }))
      );
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setAuthMode('supabase');
        setIsAuthenticated(true);
        loadLiveSupabaseData(data.session.user.id, data.session.user.email ?? '');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthMode('supabase');
        setIsAuthenticated(true);
        loadLiveSupabaseData(session.user.id, session.user.email ?? '');
      } else {
        setAuthMode('demo');
        setSupabaseConnected(false);
        setMfaRequiredPending(false);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const loginWithSupabase = async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    setAuthMode('supabase');
    setIsAuthenticated(true);
    return null;
  };

  const completePasswordChange = async (newPassword: string): Promise<string | null> => {
    if (!supabase) return 'Supabase is not configured.';
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return error.message;

    await supabase
      .from('profiles')
      .update({ must_change_password: false })
      .eq('id', currentUser.id);

    setCurrentUser((prev) => ({ ...prev, mustChangePassword: false }));
    return null;
  };

  const completeMfaVerification = async (): Promise<void> => {
    if (supabase) {
      await supabase
        .from('profiles')
        .update({ mfa_verified: true })
        .eq('id', currentUser.id);
    }
    setCurrentUser((prev) => ({ ...prev, mfaEnabled: true }));
    setMfaRequiredPending(false);
    await addAuditLog('AUTH_MFA_VERIFIED', `Session (${currentUser.email})`, 'Verified');
  };

  const addAuditLog = async (
    eventType: AuditLogEntry['eventType'],
    target: string,
    outcome: AuditLogEntry['outcome']
  ) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      actor: currentUser.fullName,
      role: currentUser.role,
      eventType,
      target,
      outcome,
    };
    setAuditLogs((prev) => [entry, ...prev]);

    if (authMode === 'supabase' && supabase) {
      await supabase.from('audit_logs').insert({
        actor_id: currentUser.id,
        actor_name: currentUser.fullName,
        actor_role: currentUser.role,
        event_type: eventType,
        target,
        outcome,
      });
    }
  };

  const provisionUser = async (input: ProvisionUserInput): Promise<string | null> => {
    if (authMode === 'supabase' && supabase) {
      const { data, error } = await supabase.functions.invoke('admin-create-user', {
        body: input,
      });
      if (error) return error.message;
      if (data?.error) return data.error;
      await loadLiveSupabaseData(currentUser.id, currentUser.email);
      return null;
    }

    // Demo mode simulation
    const newId = `usr-${Date.now()}`;
    const initials = input.fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const newProfile: UserProfile = {
      id: newId,
      fullName: input.fullName,
      email: input.email,
      jobTitle: input.jobTitle,
      role: input.role,
      roleLabel: ROLE_META[input.role].label,
      businessUnitId: input.businessUnitId,
      department: input.department,
      mfaEnabled: false,
      mustChangePassword: true,
      employmentStatus: 'active',
      avatarInitials: initials || 'OC',
    };
    setAdminProfiles((prev) => [newProfile, ...prev]);
    setDirectoryEmployees((prev) => [
      {
        id: newId,
        fullName: input.fullName,
        jobTitle: input.jobTitle,
        businessUnitId: input.businessUnitId,
        department: input.department,
        email: input.email,
        workPhone: 'Pending',
        location: 'OCI Group',
        initials: initials || 'OC',
      },
      ...prev,
    ]);
    await addAuditLog('ROLE_ASSIGNMENT_CHANGE', `Provisioned ${input.email}`, 'Allowed');
    return null;
  };

  const updateUserProfileRole = async (
    userId: string,
    role: RoleCode,
    businessUnitId: BusinessUnitId,
    employmentStatus: UserProfile['employmentStatus']
  ): Promise<string | null> => {
    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({ role, business_unit_id: businessUnitId, employment_status: employmentStatus })
        .eq('id', userId);
      if (error) return error.message;
    }

    setAdminProfiles((prev) =>
      prev.map((p) =>
        p.id === userId
          ? {
              ...p,
              role,
              roleLabel: ROLE_META[role].label,
              businessUnitId,
              employmentStatus,
            }
          : p
      )
    );
    await addAuditLog(
      'ROLE_ASSIGNMENT_CHANGE',
      `Updated user ${userId} -> ${role} (${businessUnitId}, ${employmentStatus})`,
      'Allowed'
    );
    return null;
  };

  const publishAnnouncement = async (input: PublishAnnouncementInput): Promise<string | null> => {
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: input.title,
      summary: input.summary,
      body: input.body,
      priority: input.priority,
      targetScope: input.targetScope,
      author: currentUser.fullName,
      publishedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      expiresAt: '2027-03-31',
      requiresAcknowledgement: input.requiresAcknowledgement,
      acknowledged: false,
    };
    setAnnouncements((prev) => [newAnn, ...prev]);

    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase.from('announcements').insert({
        title: input.title,
        summary: input.summary,
        body: input.body,
        priority: input.priority,
        target_scope: input.targetScope,
        author_id: currentUser.id,
        author_name: currentUser.fullName,
        requires_acknowledgement: input.requiresAcknowledgement,
      });
      if (error) return error.message;
    }
    return null;
  };

  const loginAsDemo = (personaId?: string) => {
    if (personaId) {
      const found = DEMO_PERSONAS.find((p) => p.id === personaId);
      if (found) setCurrentUser(found);
    }
    setAuthMode('demo');
    setMfaRequiredPending(false);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    if (authMode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
    setMfaRequiredPending(false);
    setIsAuthenticated(false);
  };

  const switchPersona = (personaId: string) => {
    const found = DEMO_PERSONAS.find((p) => p.id === personaId);
    if (found) setCurrentUser(found);
  };

  const switchRoleAndSbu = (role: RoleCode, sbu: BusinessUnitId) => {
    setCurrentUser((prev) => ({
      ...prev,
      role,
      roleLabel: ROLE_META[role].label,
      businessUnitId: sbu,
      mfaEnabled: ROLE_META[role].requiresMfa || prev.mfaEnabled,
    }));
  };

  const acknowledgeAnnouncement = async (id: string) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
    if (authMode === 'supabase' && supabase) {
      await supabase.from('announcement_acknowledgements').upsert({
        announcement_id: id,
        user_id: currentUser.id,
      });
    }
  };

  const computeSha256 = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const uploadDocumentFile = async (input: UploadDocumentInput): Promise<string | null> => {
    const { file, title, category, documentType, classification } = input;
    const targetBucket: WorkplaceDocument['bucket'] =
      classification === 'Confidential HR'
        ? 'hr-confidential'
        : classification === 'SBU-Restricted'
          ? 'sbu-documents'
          : 'group-documents';

    const safeFileName = (file?.name || `${title.toLowerCase().replace(/\s+/g, '-')}.pdf`).replace(
      /[^a-zA-Z0-9._-]/g,
      '-'
    );

    if (authMode === 'supabase' && supabase && file) {
      if (file.size > 25 * 1024 * 1024) {
        return 'File exceeds the 25 MB maximum upload size.';
      }

      const checksum = await computeSha256(file);
      const { data: docRow, error: docErr } = await supabase
        .from('documents')
        .insert({
          title,
          document_type: documentType,
          category,
          classification,
          business_unit_id: currentUser.businessUnitId,
          department: currentUser.department,
          owner_user_id: currentUser.id,
          owner_name: currentUser.fullName,
          current_version: 'v1.0',
          workflow_status: 'submitted_for_review',
        })
        .select('id')
        .single();

      if (docErr || !docRow) {
        return docErr?.message || 'Failed to create document record.';
      }

      const tempPath = `${crypto.randomUUID()}/${safeFileName}`;
      const { error: storageErr } = await supabase.storage
        .from('temporary-uploads')
        .upload(tempPath, file, { contentType: file.type || 'application/octet-stream' });

      if (storageErr) {
        return storageErr.message;
      }

      const { data: verRow, error: verErr } = await supabase
        .from('document_versions')
        .insert({
          document_id: docRow.id,
          version_number: 'v1.0',
          bucket_id: 'temporary-uploads',
          object_path: tempPath,
          original_filename: file.name,
          detected_mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
          checksum_sha256: checksum,
          scan_status: 'pending_scan',
          uploaded_by: currentUser.id,
        })
        .select('id')
        .single();

      if (verErr || !verRow) {
        return verErr?.message || 'Failed to create document version record.';
      }

      const categorySlug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const targetPath =
        classification === 'SBU-Restricted'
          ? `${currentUser.businessUnitId}/${categorySlug}/${docRow.id}/v1.0/${safeFileName}`
          : `${categorySlug}/${docRow.id}/v1.0/${safeFileName}`;

      const { data: promoData, error: promoErr } = await supabase.functions.invoke(
        'promote-document',
        {
          body: {
            documentId: docRow.id,
            versionId: verRow.id,
            tempPath,
            targetBucket,
            targetPath,
            originalFilename: file.name,
          },
        }
      );

      if (promoErr || promoData?.error) {
        await loadLiveSupabaseData(currentUser.id, currentUser.email);
        return promoErr?.message || promoData?.error || 'Validation failed.';
      }

      await loadLiveSupabaseData(currentUser.id, currentUser.email);
      return null;
    }

    // Demo fallback simulation
    const newId = `doc-${Date.now()}`;
    const stagedDoc: WorkplaceDocument = {
      id: newId,
      title,
      documentType,
      category,
      classification,
      businessUnitId: currentUser.businessUnitId,
      bucket: 'temporary-uploads',
      objectPath: `upload-${newId.slice(-5)}/${safeFileName}`,
      currentVersion: 'v1.0',
      status: 'submitted_for_review',
      scanStatus: 'pending_scan',
      ownerName: currentUser.fullName,
      effectiveDate: 'Pending Scan',
      reviewDueDate: '2027-12-31',
      sizeLabel: file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : '1.1 MB',
    };

    setDocuments((prev) => [stagedDoc, ...prev]);

    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === newId
            ? {
                ...d,
                bucket: targetBucket,
                scanStatus: 'clean',
                status: 'published',
                effectiveDate: new Date().toISOString().slice(0, 10),
              }
            : d
        )
      );
    }, 1500);
    return null;
  };

  const uploadNewVersion = async (doc: WorkplaceDocument, file: File): Promise<string | null> => {
    const currentNum = parseInt(doc.currentVersion.replace(/[^0-9]/g, ''), 10) || 1;
    const nextVersion = `v${currentNum + 1}.0`;
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');

    if (authMode === 'supabase' && supabase) {
      const checksum = await computeSha256(file);
      const tempPath = `${crypto.randomUUID()}/${safeFileName}`;
      const { error: storageErr } = await supabase.storage
        .from('temporary-uploads')
        .upload(tempPath, file, { contentType: file.type || 'application/octet-stream' });

      if (storageErr) return storageErr.message;

      const { data: verRow, error: verErr } = await supabase
        .from('document_versions')
        .insert({
          document_id: doc.id,
          version_number: nextVersion,
          bucket_id: 'temporary-uploads',
          object_path: tempPath,
          original_filename: file.name,
          detected_mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
          checksum_sha256: checksum,
          scan_status: 'pending_scan',
          uploaded_by: currentUser.id,
        })
        .select('id')
        .single();

      if (verErr || !verRow) return verErr?.message || 'Failed to record new version.';

      await supabase
        .from('documents')
        .update({ current_version: nextVersion, updated_at: new Date().toISOString() })
        .eq('id', doc.id);

      const categorySlug = doc.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const targetBucket: WorkplaceDocument['bucket'] =
        doc.classification === 'Confidential HR'
          ? 'hr-confidential'
          : doc.classification === 'SBU-Restricted'
            ? 'sbu-documents'
            : 'group-documents';
      const targetPath =
        doc.classification === 'SBU-Restricted'
          ? `${doc.businessUnitId}/${categorySlug}/${doc.id}/${nextVersion}/${safeFileName}`
          : `${categorySlug}/${doc.id}/${nextVersion}/${safeFileName}`;

      const { data: promoData, error: promoErr } = await supabase.functions.invoke(
        'promote-document',
        {
          body: {
            documentId: doc.id,
            versionId: verRow.id,
            tempPath,
            targetBucket,
            targetPath,
            originalFilename: file.name,
          },
        }
      );

      await loadLiveSupabaseData(currentUser.id, currentUser.email);
      if (promoErr || promoData?.error) return promoErr?.message || promoData?.error;
      return null;
    }

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              currentVersion: nextVersion,
              versions: [
                {
                  id: `ver-${Date.now()}`,
                  documentId: doc.id,
                  versionNumber: nextVersion,
                  bucket: d.bucket,
                  objectPath: `${d.objectPath.split('/').slice(0, -1).join('/')}/${safeFileName}`,
                  originalFilename: file.name,
                  sizeBytes: file.size,
                  scanStatus: 'clean',
                  createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                },
                ...(d.versions ?? []),
              ],
            }
          : d
      )
    );
    return null;
  };

  const reviewDocument = async (
    doc: WorkplaceDocument,
    decision: DocumentReviewEntry['decision'],
    comments: string
  ): Promise<string | null> => {
    const nextStatus: WorkplaceDocument['status'] =
      decision === 'approved' ? 'published' : 'draft';

    if (authMode === 'supabase' && supabase) {
      const { error: revErr } = await supabase.from('document_reviews').insert({
        document_id: doc.id,
        version_id: doc.currentVersionId ?? null,
        reviewer_id: currentUser.id,
        decision,
        comments,
      });
      if (revErr) return revErr.message;

      const { error: docErr } = await supabase
        .from('documents')
        .update({
          workflow_status: nextStatus,
          effective_at: decision === 'approved' ? new Date().toISOString().slice(0, 10) : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', doc.id);
      if (docErr) return docErr.message;
    }

    setDocuments((prev) =>
      prev.map((d) => (d.id === doc.id ? { ...d, status: nextStatus } : d))
    );
    await addAuditLog('DOCUMENT_REVIEWED', `${doc.title} (${decision})`, 'Allowed');
    return null;
  };

  const getSignedDocumentUrl = async (doc: WorkplaceDocument): Promise<string | null> => {
    if (authMode === 'supabase' && supabase) {
      const { data, error } = await supabase.storage
        .from(doc.bucket)
        .createSignedUrl(doc.objectPath, 60);

      await supabase.from('document_access_events').insert({
        document_id: doc.id,
        version_id: doc.currentVersionId ?? null,
        actor_id: currentUser.id,
        access_method: !error && data?.signedUrl ? 'signed_url' : 'denied',
        outcome: !error && data?.signedUrl ? 'Allowed' : 'Blocked',
      });

      if (!error && data?.signedUrl) {
        return data.signedUrl;
      }
    }
    return null;
  };

  const initiateSigning = async (title: string, sourceDoc: string, signerName: string) => {
    const reqId = `ZS-2026-${Math.floor(88500 + Math.random() * 499)}`;
    const signers = [
      { name: currentUser.fullName, role: 'Initiator', status: 'Signed' as const },
      { name: signerName, role: 'External / Designated Signer', status: 'Pending' as const },
    ];
    const newTx: SigningTransaction = {
      id: `sig-${Date.now()}`,
      zohoRequestId: reqId,
      title,
      sourceDocumentTitle: sourceDoc,
      initiator: currentUser.fullName,
      businessUnitId: currentUser.businessUnitId,
      signers,
      status: 'sent',
      dueDate: '2026-12-31',
      updatedAt: 'Just now',
    };
    setSigningTransactions((prev) => [newTx, ...prev]);

    if (authMode === 'supabase' && supabase) {
      await supabase.from('signing_transactions').insert({
        zoho_request_id: reqId,
        title,
        source_document_title: sourceDoc,
        initiator_id: currentUser.id,
        initiator_name: currentUser.fullName,
        business_unit_id: currentUser.businessUnitId,
        signers,
        status: 'sent',
        due_date: '2026-12-31',
      });
    }
    await addAuditLog('ZOHO_SIGN_INITIATED', reqId, 'Verified');
  };

  const createTicket: WorkplaceContextValue['createTicket'] = async (ticket) => {
    const isSec = ticket.type === 'security_incident';
    const ref = `${isSec ? 'SEC' : 'IT'}-2026-${Math.floor(1100 + Math.random() * 899)}`;
    const entry: ServiceTicket = {
      ...ticket,
      id: `tkt-${Date.now()}`,
      ticketRef: ref,
      status: 'Open',
      requester: currentUser.fullName,
      businessUnitId: currentUser.businessUnitId,
      createdAt: 'Just now',
    };
    setTickets((prev) => [entry, ...prev]);

    if (authMode === 'supabase' && supabase) {
      if (isSec) {
        await supabase.from('security_incidents').insert({
          incident_ref: ref,
          title: ticket.title,
          category: ticket.category,
          urgency: ticket.urgency,
          reporter_id: currentUser.id,
          reporter_name: currentUser.fullName,
          business_unit_id: currentUser.businessUnitId,
        });
      } else {
        await supabase.from('service_tickets').insert({
          ticket_ref: ref,
          title: ticket.title,
          category: ticket.category,
          urgency: ticket.urgency,
          requester_id: currentUser.id,
          requester_name: currentUser.fullName,
          business_unit_id: currentUser.businessUnitId,
        });
      }
    }

    if (isSec) {
      await addAuditLog('SECURITY_INCIDENT_LOGGED', ref, 'Verified');
    }
  };

  const submitSelfService = async (
    formType: SelfServiceRequest['formType'],
    summary: string
  ) => {
    const ref = `HR-SS-2026-${Math.floor(320 + Math.random() * 600)}`;
    const entry: SelfServiceRequest = {
      id: `ss-${Date.now()}`,
      ref,
      formType,
      summary,
      status: 'Submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
      businessUnitId: currentUser.businessUnitId,
    };
    setSelfServiceRequests((prev) => [entry, ...prev]);

    if (authMode === 'supabase' && supabase) {
      await supabase.from('self_service_requests').insert({
        ref,
        user_id: currentUser.id,
        business_unit_id: currentUser.businessUnitId,
        form_type: formType,
        summary,
      });
    }
  };

  const toggleEventRegistration = async (eventId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              registered: !e.registered,
              registeredCount: e.registered ? e.registeredCount - 1 : e.registeredCount + 1,
            }
          : e
      )
    );
    if (authMode === 'supabase' && supabase) {
      await supabase.from('event_registrations').upsert({
        event_id: eventId,
        user_id: currentUser.id,
      });
    }
  };

  const applaudRecognition = async (id: string) => {
    setRecognition((prev) =>
      prev.map((r) => (r.id === id ? { ...r, applauseCount: r.applauseCount + 1 } : r))
    );
  };

  const submitIdea = async (input: {
    title: string;
    description: string;
    category: string;
    scope: 'sbu' | 'group';
  }): Promise<string | null> => {
    const targetSbu: BusinessUnitId =
      input.scope === 'group' ? 'group' : currentUser.businessUnitId;
    const newIdea: IdeaEntry = {
      id: `idea-${Date.now()}`,
      title: input.title,
      description: input.description,
      category: input.category,
      scope: input.scope,
      businessUnitId: targetSbu,
      authorName: currentUser.fullName,
      status: 'submitted',
      upvotes: 1,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setIdeas((prev) => [newIdea, ...prev]);

    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase.from('ideas').insert({
        title: input.title,
        description: input.description,
        category: input.category,
        scope: input.scope,
        business_unit_id: targetSbu,
        author_id: currentUser.id,
        author_name: currentUser.fullName,
      });
      if (error) return error.message;
      await loadLiveSupabaseData(currentUser.id, currentUser.email);
    }
    return null;
  };

  const updateIdeaStatus = async (
    ideaId: string,
    status: IdeaStatus,
    validatorNotes: string
  ): Promise<string | null> => {
    setIdeas((prev) =>
      prev.map((i) => (i.id === ideaId ? { ...i, status, validatorNotes } : i))
    );
    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase
        .from('ideas')
        .update({
          status,
          validator_notes: validatorNotes,
          validated_by: currentUser.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', ideaId);
      if (error) return error.message;
    }
    return null;
  };

  const upvoteIdea = async (ideaId: string) => {
    const target = ideas.find((i) => i.id === ideaId);
    const nextVotes = (target?.upvotes ?? 0) + 1;
    setIdeas((prev) => prev.map((i) => (i.id === ideaId ? { ...i, upvotes: nextVotes } : i)));
    if (authMode === 'supabase' && supabase) {
      await supabase.from('ideas').update({ upvotes: nextVotes }).eq('id', ideaId);
    }
  };

  const addTrackerItem = async (
    item: Omit<StrategyTrackerItem, 'id'>
  ): Promise<string | null> => {
    const newEntry: StrategyTrackerItem = {
      ...item,
      id: `trk-${Date.now()}`,
    };
    setTrackerItems((prev) => [...prev, newEntry]);

    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase.from('strategy_tracker_items').insert({
        business_unit_id: item.businessUnitId,
        unit_label: item.unitLabel,
        initiative_no: item.initiativeNo,
        initiative_title: item.initiativeTitle,
        sub_initiative_no: item.subInitiativeNo || null,
        sub_initiative_title: item.subInitiativeTitle || null,
        activity_no: item.activityNo || null,
        activity_title: item.activityTitle || null,
        sub_activity_no: item.subActivityNo || null,
        sub_activity_title: item.subActivityTitle || null,
        responsible_unit: item.responsibleUnit || null,
        responsible_position: item.responsiblePosition || null,
        responsible_name: item.responsibleName || null,
        planned_start_date: item.plannedStartDate || null,
        planned_end_date: item.plannedEndDate || null,
        actual_start_date: item.actualStartDate || null,
        actual_end_date: item.actualEndDate || null,
        staff_remarks: item.staffRemarks || null,
        supervisor_remarks: item.supervisorRemarks || null,
        notes: item.notes || null,
        created_by: currentUser.id,
      });
      if (error) return error.message;
      await loadLiveSupabaseData(currentUser.id, currentUser.email);
    }
    return null;
  };

  const updateTrackerDates = async (
    itemId: string,
    actualStartDate: string,
    actualEndDate: string,
    staffRemarks: string,
    supervisorRemarks: string
  ): Promise<string | null> => {
    setTrackerItems((prev) =>
      prev.map((t) =>
        t.id === itemId
          ? {
              ...t,
              actualStartDate: actualStartDate || undefined,
              actualEndDate: actualEndDate || undefined,
              staffRemarks: staffRemarks || undefined,
              supervisorRemarks: supervisorRemarks || undefined,
            }
          : t
      )
    );
    if (authMode === 'supabase' && supabase) {
      const { error } = await supabase
        .from('strategy_tracker_items')
        .update({
          actual_start_date: actualStartDate || null,
          actual_end_date: actualEndDate || null,
          staff_remarks: staffRemarks || null,
          supervisor_remarks: supervisorRemarks || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', itemId);
      if (error) return error.message;
    }
    return null;
  };

  const toggleStrategicLead = async (userId: string, isLead: boolean) => {
    if (authMode === 'supabase' && supabase) {
      await supabase
        .from('profiles')
        .update({ is_strategic_lead: isLead })
        .eq('id', userId);
    }
    setAdminProfiles((prev) =>
      prev.map((p) => (p.id === userId ? { ...p, isStrategicLead: isLead } : p))
    );
    if (userId === currentUser.id) {
      setCurrentUser((prev) => ({ ...prev, isStrategicLead: isLead }));
    }
    await addAuditLog(
      'ROLE_ASSIGNMENT_CHANGE',
      `Set Strategic Lead=${isLead} for user ${userId}`,
      'Allowed'
    );
  };

  return (
    <WorkplaceContext.Provider
      value={{
        isAuthenticated,
        authMode,
        supabaseConnected,
        mfaRequiredPending,
        loginWithSupabase,
        completePasswordChange,
        completeMfaVerification,
        loginAsDemo,
        logout,
        currentUser,
        businessUnits,
        groupDepartments,
        directoryEmployees,
        adminProfiles,
        provisionUser,
        updateUserProfileRole,
        switchPersona,
        switchRoleAndSbu,
        announcements,
        publishAnnouncement,
        acknowledgeAnnouncement,
        documents,
        uploadDocumentFile,
        uploadNewVersion,
        reviewDocument,
        getSignedDocumentUrl,
        signingTransactions,
        initiateSigning,
        ramsRequests,
        tickets,
        createTicket,
        selfServiceRequests,
        submitSelfService,
        events,
        toggleEventRegistration,
        recognition,
        applaudRecognition,
        ideas,
        submitIdea,
        updateIdeaStatus,
        upvoteIdea,
        trackerItems,
        addTrackerItem,
        updateTrackerDates,
        toggleStrategicLead,
        auditLogs,
        addAuditLog,
      }}
    >
      {children}
    </WorkplaceContext.Provider>
  );
};

export function useWorkplace(): WorkplaceContextValue {
  const ctx = useContext(WorkplaceContext);
  if (!ctx) throw new Error('useWorkplace must be used inside WorkplaceProvider');
  return ctx;
}
