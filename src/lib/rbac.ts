import type { BusinessUnitId, RoleCode, WorkplaceDocument } from '../types/workplace';

export const ROLE_META: Record<
  RoleCode,
  { label: string; badgeColor: string; requiresMfa: boolean; summary: string }
> = {
  super_admin: {
    label: 'Super Administrator',
    badgeColor: 'bg-[#FEF0EB] text-[#D94A17] border-[#F15A24]/30',
    requiresMfa: true,
    summary: 'Platform configuration, global user/role admin, integrations & audit oversight',
  },
  group_executive: {
    label: 'Group Management / Executive',
    badgeColor: 'bg-[#FFF9E6] text-[#9A6700] border-[#FBBD00]/40',
    requiresMfa: true,
    summary: 'Group-level dashboards, approved reports & Group-wide communications',
  },
  sbu_admin: {
    label: 'SBU Administrator',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    requiresMfa: true,
    summary: 'Manage users, content & reporting within assigned SBU scope',
  },
  dept_admin: {
    label: 'Department Administrator',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    requiresMfa: false,
    summary: 'Manage departmental content, forms and operational records',
  },
  hr_admin: {
    label: 'HR Administrator',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    requiresMfa: true,
    summary: 'Manage HR self-service requests and restricted HR confidential records',
  },
  manager_approver: {
    label: 'Manager / Approver',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    requiresMfa: false,
    summary: 'View team information and act on delegated RAMS & document approvals',
  },
  standard_employee: {
    label: 'Standard Employee',
    badgeColor: 'bg-gray-100 text-[#4D4D4D] border-[#E6E6E6]',
    requiresMfa: false,
    summary: 'View Group-wide content, own SBU docs, self-service & signing tasks',
  },
  it_agent: {
    label: 'IT / Service Desk Agent',
    badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    requiresMfa: true,
    summary: 'Manage IT tickets and assets within assigned support scope',
  },
};

export function canAccessAdmin(role: RoleCode): boolean {
  return ['super_admin', 'group_executive', 'sbu_admin'].includes(role);
}

export function canViewSecurityIncidents(role: RoleCode): boolean {
  return ['super_admin', 'group_executive'].includes(role);
}

export function canViewHrConfidential(role: RoleCode): boolean {
  return ['hr_admin', 'super_admin'].includes(role);
}

export function isGroupStrategicLead(user: {
  role: RoleCode;
  department?: string;
  isStrategicLead?: boolean;
}): boolean {
  return (
    user.role === 'super_admin' ||
    user.role === 'group_executive' ||
    Boolean(user.isStrategicLead) ||
    user.department === 'Strategic Management'
  );
}

export function canValidateIdeas(user: {
  role: RoleCode;
  department?: string;
  isStrategicLead?: boolean;
}): boolean {
  return (
    isGroupStrategicLead(user) ||
    ['sbu_admin', 'dept_admin', 'manager_approver'].includes(user.role)
  );
}

export function canViewDocument(
  doc: WorkplaceDocument,
  userRole: RoleCode,
  userSbu: BusinessUnitId
): boolean {
  if (doc.classification === 'Confidential HR') {
    return canViewHrConfidential(userRole);
  }
  if (doc.classification === 'Group-Wide') {
    return true;
  }
  if (doc.classification === 'SBU-Restricted') {
    if (userRole === 'super_admin' || userRole === 'group_executive') return true;
    return doc.businessUnitId === userSbu;
  }
  if (doc.classification === 'Signed Record') {
    if (userRole === 'super_admin' || userRole === 'group_executive') return true;
    return doc.businessUnitId === userSbu;
  }
  return false;
}
