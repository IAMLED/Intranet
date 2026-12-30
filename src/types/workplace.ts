export type RoleCode =
  | 'super_admin'
  | 'group_executive'
  | 'sbu_admin'
  | 'dept_admin'
  | 'hr_admin'
  | 'manager_approver'
  | 'standard_employee'
  | 'it_agent';

export type BusinessUnitId = 'group' | 'sbu-1' | 'sbu-2' | 'sbu-3' | 'sbu-4' | 'sbu-5' | 'sbu-6';

export interface BusinessUnit {
  id: BusinessUnitId;
  code: string;
  name: string;
  sector: string;
}

export interface Department {
  id: string;
  name: string;
  businessUnitId: BusinessUnitId;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  jobTitle: string;
  role: RoleCode;
  roleLabel: string;
  businessUnitId: BusinessUnitId;
  department: string;
  mfaEnabled: boolean;
  isStrategicLead?: boolean;
  mustChangePassword?: boolean;
  employmentStatus: 'active' | 'suspended' | 'terminated';
  avatarInitials: string;
  managerName?: string;
}

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  body: string;
  priority: 'mandatory' | 'urgent' | 'normal';
  targetScope: 'All Employees' | string;
  author: string;
  publishedAt: string;
  expiresAt: string;
  requiresAcknowledgement: boolean;
  acknowledged: boolean;
  attachmentName?: string;
}

export type StorageBucket =
  | 'group-documents'
  | 'sbu-documents'
  | 'hr-confidential'
  | 'signed-documents'
  | 'training-resources'
  | 'temporary-uploads';

export type DocumentLifecycleStatus =
  | 'draft'
  | 'submitted_for_review'
  | 'approved'
  | 'published'
  | 'superseded'
  | 'archived';

export type MalwareScanStatus = 'pending_scan' | 'clean' | 'quarantined';

export interface DocumentVersionEntry {
  id: string;
  documentId: string;
  versionNumber: string;
  bucket: StorageBucket;
  objectPath: string;
  originalFilename: string;
  sizeBytes?: number;
  checksumSha256?: string;
  scanStatus: MalwareScanStatus;
  createdAt: string;
}

export interface DocumentReviewEntry {
  id: string;
  documentId: string;
  decision: 'approved' | 'rejected' | 'changes_requested';
  comments?: string;
  decidedAt: string;
}

export interface WorkplaceDocument {
  id: string;
  title: string;
  documentType: 'Policy' | 'SOP' | 'Template' | 'Governance' | 'HR Record' | 'Operations';
  category: string;
  classification: 'Group-Wide' | 'SBU-Restricted' | 'Confidential HR' | 'Signed Record';
  businessUnitId: BusinessUnitId;
  bucket: StorageBucket;
  objectPath: string;
  currentVersion: string;
  currentVersionId?: string;
  status: DocumentLifecycleStatus;
  scanStatus: MalwareScanStatus;
  ownerName: string;
  effectiveDate: string;
  reviewDueDate: string;
  sizeLabel: string;
  versions?: DocumentVersionEntry[];
}

export type ZohoSignStatus =
  | 'draft'
  | 'awaiting_approval'
  | 'sent'
  | 'viewed'
  | 'partially_signed'
  | 'completed'
  | 'declined'
  | 'expired'
  | 'cancelled';

export interface SigningTransaction {
  id: string;
  zohoRequestId: string;
  title: string;
  sourceDocumentTitle: string;
  initiator: string;
  businessUnitId: BusinessUnitId;
  signers: { name: string; role: string; status: 'Signed' | 'Pending' | 'Viewed' }[];
  status: ZohoSignStatus;
  dueDate: string;
  updatedAt: string;
  executedObjectPath?: string;
}

export interface RamsRequest {
  id: string;
  ramsRef: string;
  title: string;
  category: string;
  requester: string;
  businessUnitId: BusinessUnitId;
  currentApprover: string;
  nextAction: string;
  status: 'Pending Approval' | 'In Review' | 'Approved' | 'Returned' | 'Completed';
  updatedAt: string;
  deepLink: string;
}

export interface EmployeeDirectoryEntry {
  id: string;
  fullName: string;
  jobTitle: string;
  businessUnitId: BusinessUnitId;
  department: string;
  email: string;
  workPhone: string;
  location: string;
  managerId?: string;
  managerName?: string;
  initials: string;
}

export interface ServiceTicket {
  id: string;
  ticketRef: string;
  type: 'it_support' | 'security_incident';
  title: string;
  category: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'Triaged' | 'In Progress' | 'Resolved';
  requester: string;
  businessUnitId: BusinessUnitId;
  assignee?: string;
  createdAt: string;
}

export interface SelfServiceRequest {
  id: string;
  ref: string;
  formType: 'Profile Update' | 'Leave Enquiry' | 'HR Letter Request' | 'Benefits Update';
  summary: string;
  status: 'Submitted' | 'Under HR Review' | 'Completed';
  submittedAt: string;
  businessUnitId: BusinessUnitId;
}

export interface TrainingResource {
  id: string;
  title: string;
  topic: string;
  mandatory: boolean;
  targetScope: string;
  duration: string;
  progress: number;
  status: 'Not Started' | 'In Progress' | 'Completed';
}

export interface WorkplaceEvent {
  id: string;
  title: string;
  scope: string;
  date: string;
  time: string;
  location: string;
  mode: 'Online' | 'In-Person' | 'Hybrid';
  organiser: string;
  registeredCount: number;
  capacity: number;
  registered: boolean;
}

export interface RecognitionItem {
  id: string;
  recipient: string;
  recipientSbu: string;
  nominatedBy: string;
  badge: string;
  message: string;
  publishedAt: string;
  applauseCount: number;
}

export type IdeaStatus =
  | 'submitted'
  | 'under_validation'
  | 'approved_for_implementation'
  | 'implemented'
  | 'rejected';

export interface IdeaEntry {
  id: string;
  title: string;
  description: string;
  category: string;
  scope: 'sbu' | 'group';
  businessUnitId: BusinessUnitId;
  authorName: string;
  status: IdeaStatus;
  validatorNotes?: string;
  upvotes: number;
  createdAt: string;
}

export interface StrategyTrackerItem {
  id: string;
  businessUnitId: BusinessUnitId;
  unitLabel: string;
  initiativeNo: string;
  initiativeTitle: string;
  subInitiativeNo?: string;
  subInitiativeTitle?: string;
  activityNo?: string;
  activityTitle?: string;
  subActivityNo?: string;
  subActivityTitle?: string;
  responsibleUnit?: string;
  responsiblePosition?: string;
  responsibleName?: string;
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  staffRemarks?: string;
  supervisorRemarks?: string;
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  eventType:
    | 'DOCUMENT_DOWNLOAD'
    | 'DOCUMENT_PROMOTED'
    | 'DOCUMENT_REVIEWED'
    | 'ZOHO_SIGN_INITIATED'
    | 'ZOHO_WEBHOOK_VERIFIED'
    | 'ROLE_ASSIGNMENT_CHANGE'
    | 'RAMS_SYNC'
    | 'SECURITY_INCIDENT_LOGGED'
    | 'AUTH_MFA_VERIFIED';
  target: string;
  outcome: 'Allowed' | 'Blocked' | 'Verified';
}
