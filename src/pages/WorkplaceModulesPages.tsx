import React, { useState } from 'react';
import {
  Award,
  Calendar,
  GraduationCap,
  Headset,
  HeartHandshake,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { TRAINING_RESOURCES } from '../data/mockWorkplaceData';
import { canAccessAdmin, canViewSecurityIncidents, ROLE_META } from '../lib/rbac';
import { StatusBadge } from '../components/StatusBadge';
import type {
  BusinessUnitId,
  RoleCode,
  SelfServiceRequest,
  ServiceTicket,
  UserProfile,
} from '../types/workplace';

export const SelfServicePage: React.FC = () => {
  const { selfServiceRequests, submitSelfService } = useWorkplace();
  const [formType, setFormType] = useState<SelfServiceRequest['formType']>('HR Letter Request');
  const [summary, setSummary] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    submitSelfService(formType, summary.trim());
    setSummary('');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#2B2B2B]">Employee Self-Service</h1>
        <p className="text-sm text-[#4D4D4D]">
          Submit profile updates, leave enquiries, and HR requests. Records are strictly isolated
          to you and authorised HR personnel.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <UserCheck className="h-4 w-4 text-[#F15A24]" />
          <h2 className="text-sm font-bold text-[#2B2B2B]">New HR Self-Service Request</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <select
            value={formType}
            onChange={(e) => setFormType(e.target.value as SelfServiceRequest['formType'])}
            className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
          >
            <option>HR Letter Request</option>
            <option>Profile Update</option>
            <option>Leave Enquiry</option>
            <option>Benefits Update</option>
          </select>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Brief request details..."
            required
            className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2 focus:border-[#F15A24] focus:outline-none"
          />
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-[#F15A24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D94A17]"
          >
            Submit Request
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#E6E6E6] bg-white">
        <div className="border-b border-[#E6E6E6] px-5 py-3">
          <h2 className="text-sm font-bold text-[#2B2B2B]">My Submitted Requests</h2>
        </div>
        <div className="divide-y divide-[#E6E6E6]">
          {selfServiceRequests.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#2B2B2B]">
                  {r.formType} <span className="font-mono text-xs text-[#4D4D4D]">({r.ref})</span>
                </p>
                <p className="text-xs text-[#4D4D4D]">
                  {r.summary} • Submitted {r.submittedAt}
                </p>
              </div>
              <StatusBadge
                label={r.status}
                tone={r.status === 'Completed' ? 'green' : 'gold'}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SupportPage: React.FC<{ mode: 'it_support' | 'security_incident' }> = ({ mode }) => {
  const { tickets, createTicket, currentUser } = useWorkplace();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(
    mode === 'security_incident' ? 'Phishing / Social Engineering' : 'Network & Access'
  );
  const [urgency, setUrgency] = useState<ServiceTicket['urgency']>(
    mode === 'security_incident' ? 'Critical' : 'Medium'
  );

  const isSec = mode === 'security_incident';
  const canViewAllSec = canViewSecurityIncidents(currentUser.role);

  const visibleTickets = tickets.filter((t) => {
    if (t.type !== mode) return false;
    if (isSec && !canViewAllSec) {
      return t.requester === currentUser.fullName;
    }
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTicket({ type: mode, title: title.trim(), category, urgency });
    setTitle('');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          {isSec ? (
            <ShieldAlert className="h-6 w-6 text-red-600" />
          ) : (
            <Headset className="h-6 w-6 text-[#F15A24]" />
          )}
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            {isSec ? 'Restricted Security Incident Intake' : 'IT Service Desk'}
          </h1>
        </div>
        <p className="mt-1 text-sm text-[#4D4D4D]">
          {isSec
            ? 'Dedicated security incident route with restricted visibility. Ordinary service desk agents cannot view security incidents unless explicitly authorised.'
            : 'Submit and track IT support tickets across OCI Group business units.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
        <h2 className="mb-3 text-sm font-bold text-[#2B2B2B]">
          {isSec ? 'Report Security Incident' : 'Log New IT Support Ticket'}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isSec ? 'Describe suspicious activity...' : 'Describe IT issue...'}
            required
            className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2 focus:border-[#F15A24] focus:outline-none"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
          />
          <select
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as ServiceTicket['urgency'])}
            className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white ${
              isSec ? 'bg-red-600 hover:bg-red-700' : 'bg-[#F15A24] hover:bg-[#D94A17]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {isSec ? 'Submit Security Report' : 'Create Ticket'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#E6E6E6] bg-white">
        <div className="flex items-center justify-between border-b border-[#E6E6E6] px-5 py-3">
          <h2 className="text-sm font-bold text-[#2B2B2B]">
            {isSec ? 'Security Incidents (Visibility Scoped)' : 'Active IT Tickets'}
          </h2>
          {isSec && !canViewAllSec && (
            <span className="inline-flex items-center gap-1 text-xs text-[#4D4D4D]">
              <Lock className="h-3.5 w-3.5" /> Showing only your submitted reports
            </span>
          )}
        </div>
        <div className="divide-y divide-[#E6E6E6]">
          {visibleTickets.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#2B2B2B]">
                  {t.title}{' '}
                  <span className="font-mono text-xs text-[#4D4D4D]">({t.ticketRef})</span>
                </p>
                <p className="text-xs text-[#4D4D4D]">
                  {t.category} • Reporter: {t.requester} • {t.createdAt}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={t.urgency}
                  tone={t.urgency === 'Critical' ? 'red' : t.urgency === 'High' ? 'orange' : 'gray'}
                />
                <StatusBadge label={t.status} tone="blue" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const LearningPage: React.FC = () => (
  <div className="mx-auto max-w-5xl space-y-6">
    <div>
      <h1 className="text-2xl font-bold text-[#2B2B2B]">Learning & Development</h1>
      <p className="text-sm text-[#4D4D4D]">
        Role-based and mandatory compliance training stored in private{' '}
        <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">training-resources</code>.
      </p>
    </div>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {TRAINING_RESOURCES.map((item) => (
        <div key={item.id} className="flex flex-col justify-between rounded-xl border border-[#E6E6E6] bg-white p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <GraduationCap className="h-5 w-5 text-[#F15A24]" />
              {item.mandatory && <StatusBadge label="Mandatory" tone="orange" />}
            </div>
            <h3 className="mt-3 text-base font-bold text-[#2B2B2B]">{item.title}</h3>
            <p className="mt-1 text-xs text-[#4D4D4D]">
              {item.topic} • {item.duration}
            </p>
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-medium text-[#4D4D4D]">
              <span>{item.status}</span>
              <span>{item.progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E6E6E6]">
              <div
                className="h-full rounded-full bg-[#F15A24]"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const EventsPage: React.FC = () => {
  const { events, toggleEventRegistration } = useWorkplace();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#2B2B2B]">Events & Calendar</h1>
        <p className="text-sm text-[#4D4D4D]">
          Group and SBU events, town halls, and training sessions.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {events.map((evt) => (
          <div key={evt.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="flex items-center justify-between">
              <StatusBadge label={evt.mode} tone="blue" />
              <span className="text-xs text-[#4D4D4D]">{evt.scope}</span>
            </div>
            <h3 className="mt-3 text-base font-bold text-[#2B2B2B]">{evt.title}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4D4D4D]">
              <Calendar className="h-3.5 w-3.5 text-[#F15A24]" />
              {evt.date} • {evt.time}
            </p>
            <p className="mt-1 text-xs text-[#4D4D4D]">{evt.location}</p>
            <div className="mt-4 flex items-center justify-between border-t border-[#E6E6E6] pt-3">
              <span className="text-xs text-[#4D4D4D]">
                {evt.registeredCount} / {evt.capacity} registered
              </span>
              <button
                type="button"
                onClick={() => toggleEventRegistration(evt.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  evt.registered
                    ? 'border border-[#E6E6E6] bg-white text-[#4D4D4D] hover:bg-gray-50'
                    : 'bg-[#F15A24] text-white hover:bg-[#D94A17]'
                }`}
              >
                {evt.registered ? 'Cancel Registration' : 'Register'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RecognitionPage: React.FC = () => {
  const { recognition, applaudRecognition } = useWorkplace();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#2B2B2B]">Recognition & Engagement</h1>
        <p className="text-sm text-[#4D4D4D]">
          Moderated peer and leadership recognition across OCI Group business units.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {recognition.map((rec) => (
          <div key={rec.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="flex items-center justify-between">
              <StatusBadge label={rec.badge} tone="gold" />
              <span className="text-xs text-[#4D4D4D]">{rec.publishedAt}</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Award className="h-5 w-5 text-[#F15A24]" />
              <h3 className="text-base font-bold text-[#2B2B2B]">
                {rec.recipient} <span className="text-xs font-normal text-[#4D4D4D]">({rec.recipientSbu})</span>
              </h3>
            </div>
            <p className="mt-2 text-sm text-[#4D4D4D]">{rec.message}</p>
            <div className="mt-4 flex items-center justify-between border-t border-[#E6E6E6] pt-3">
              <span className="text-xs text-[#4D4D4D]">Nominated by {rec.nominatedBy}</span>
              <button
                type="button"
                onClick={() => applaudRecognition(rec.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6E6] px-3 py-1 text-xs font-semibold text-[#2B2B2B] transition hover:border-[#F15A24] hover:text-[#F15A24]"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-[#F15A24]" />
                Applaud ({rec.applauseCount})
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminAuditPage: React.FC = () => {
  const {
    currentUser,
    businessUnits,
    groupDepartments,
    adminProfiles,
    provisionUser,
    updateUserProfileRole,
    toggleStrategicLead,
    auditLogs,
  } = useWorkplace();

  const [showProvision, setShowProvision] = useState(false);
  const [provEmail, setProvEmail] = useState('');
  const [provName, setProvName] = useState('');
  const [provJob, setProvJob] = useState('');
  const [provRole, setProvRole] = useState<RoleCode>('standard_employee');
  const [provSbu, setProvSbu] = useState<BusinessUnitId>('sbu-1');
  const [provDept, setProvDept] = useState('Operations');
  const [provTempPassword, setProvTempPassword] = useState('OCI@Temp2026!');
  const [provStatus, setProvStatus] = useState<string | null>(null);
  const [provError, setProvError] = useState<string | null>(null);

  if (!canAccessAdmin(currentUser.role)) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <Lock className="mx-auto h-8 w-8 text-red-600" />
        <h2 className="mt-2 text-lg font-bold text-red-800">Access Restricted</h2>
        <p className="mt-1 text-sm text-red-700">
          Administration & Audit Logs require Super Administrator, Group Executive, or SBU
          Administrator privileges.
        </p>
      </div>
    );
  }

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvError(null);
    setProvStatus(null);
    const err = await provisionUser({
      email: provEmail.trim(),
      fullName: provName.trim(),
      tempPassword: provTempPassword,
      role: provRole,
      businessUnitId: provSbu,
      department: provDept,
      jobTitle: provJob.trim() || 'Employee',
    });
    if (err) {
      setProvError(err);
    } else {
      setProvStatus(
        `Provisioned ${provEmail.trim()} with temporary password. User will be forced to change password & enroll MFA on first login.`
      );
      setProvEmail('');
      setProvName('');
      setProvJob('');
      setShowProvision(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#F15A24]" />
            <h1 className="text-2xl font-bold text-[#2B2B2B]">Administration & Audit Oversight</h1>
          </div>
          <p className="text-sm text-[#4D4D4D]">
            Admin-only employee provisioning, role/SBU governance, and append-only audit trail.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowProvision((s) => !s)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
        >
          <Plus className="h-4 w-4" />
          Provision Employee
        </button>
      </div>

      {provStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {provStatus}
        </div>
      )}
      {provError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {provError}
        </div>
      )}

      {showProvision && (
        <form
          onSubmit={handleProvision}
          className="space-y-4 rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-bold text-[#2B2B2B]">
            Provision New Corporate Account (Temporary Password + Forced Reset)
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="text"
              value={provName}
              onChange={(e) => setProvName(e.target.value)}
              placeholder="Full Name"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
            <input
              type="email"
              value={provEmail}
              onChange={(e) => setProvEmail(e.target.value)}
              placeholder="Corporate Email"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
            <input
              type="text"
              value={provJob}
              onChange={(e) => setProvJob(e.target.value)}
              placeholder="Job Title"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={provRole}
              onChange={(e) => setProvRole(e.target.value as RoleCode)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              {(Object.keys(ROLE_META) as RoleCode[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
            <select
              value={provSbu}
              onChange={(e) => setProvSbu(e.target.value as BusinessUnitId)}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              {businessUnits.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={provDept}
              onChange={(e) => setProvDept(e.target.value)}
              placeholder="Department"
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[#4D4D4D]">Temporary Password:</label>
              <input
                type="text"
                value={provTempPassword}
                onChange={(e) => setProvTempPassword(e.target.value)}
                required
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 font-mono text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowProvision(false)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
              >
                Create Account
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Provisioned Users & Role Management */}
      <div className="overflow-hidden rounded-xl border border-[#E6E6E6] bg-white">
        <div className="border-b border-[#E6E6E6] px-5 py-3">
          <h2 className="text-sm font-bold text-[#2B2B2B]">
            User & Role Management ({adminProfiles.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs font-semibold text-[#4D4D4D] uppercase">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Business Unit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">MFA / Onboarding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {adminProfiles.map((u) => (
                <tr key={u.id} className="hover:bg-[#F7F8FA]/60">
                  <td className="px-4 py-3">
                    <p className="text-xs font-bold text-[#2B2B2B]">{u.fullName}</p>
                    <p className="text-[11px] text-[#4D4D4D]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) =>
                        updateUserProfileRole(
                          u.id,
                          e.target.value as RoleCode,
                          u.businessUnitId,
                          u.employmentStatus
                        )
                      }
                      className="rounded border border-[#E6E6E6] bg-white px-2 py-1 text-xs"
                    >
                      {(Object.keys(ROLE_META) as RoleCode[]).map((r) => (
                        <option key={r} value={r}>
                          {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.businessUnitId}
                      onChange={(e) =>
                        updateUserProfileRole(
                          u.id,
                          u.role,
                          e.target.value as BusinessUnitId,
                          u.employmentStatus
                        )
                      }
                      className="rounded border border-[#E6E6E6] bg-white px-2 py-1 text-xs"
                    >
                      {businessUnits.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.employmentStatus}
                      onChange={(e) =>
                        updateUserProfileRole(
                          u.id,
                          u.role,
                          u.businessUnitId,
                          e.target.value as UserProfile['employmentStatus']
                        )
                      }
                      className="rounded border border-[#E6E6E6] bg-white px-2 py-1 text-xs"
                    >
                      <option value="active">active</option>
                      <option value="suspended">suspended</option>
                      <option value="terminated">terminated</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        label={u.mfaEnabled ? 'MFA Verified' : 'MFA Pending'}
                        tone={u.mfaEnabled ? 'green' : 'gold'}
                      />
                      {u.mustChangePassword && (
                        <StatusBadge label="Temp Password" tone="orange" />
                      )}
                      <label className="ml-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#4D4D4D]">
                        <input
                          type="checkbox"
                          checked={Boolean(u.isStrategicLead)}
                          onChange={(e) => toggleStrategicLead(u.id, e.target.checked)}
                        />
                        Strategic Lead
                      </label>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6 SBUs + Group HQ + 4 Group Departments */}
      <div className="rounded-xl border border-[#E6E6E6] bg-white p-5">
        <h2 className="mb-3 text-sm font-bold text-[#2B2B2B]">
          Configured Business Units ({businessUnits.length - 1} SBUs + Group HQ)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {businessUnits.map((b) => (
            <div key={b.id} className="rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] p-3">
              <p className="text-xs font-bold text-[#F15A24]">{b.code}</p>
              <p className="text-sm font-semibold text-[#2B2B2B]">{b.name}</p>
              <p className="text-xs text-[#4D4D4D]">{b.sector}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-5 mb-2.5 text-xs font-bold tracking-wide text-[#4D4D4D] uppercase">
          Group-Level Departments ({groupDepartments.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {groupDepartments.map((dept) => (
            <span
              key={dept}
              className="rounded-full border border-[#E6E6E6] bg-[#F7F8FA] px-3 py-1 text-xs font-medium text-[#2B2B2B]"
            >
              {dept}
            </span>
          ))}
        </div>
      </div>

      {/* Append-only Audit Log Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6E6E6] bg-white">
        <div className="border-b border-[#E6E6E6] px-5 py-3">
          <h2 className="text-sm font-bold text-[#2B2B2B]">Immutable Audit Trail</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs font-semibold text-[#4D4D4D] uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor & Role</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E6E6]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F7F8FA]/60">
                  <td className="px-4 py-3 font-mono text-xs text-[#4D4D4D]">{log.timestamp}</td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-[#2B2B2B]">{log.actor}</p>
                    <p className="text-[11px] text-[#4D4D4D]">{log.role}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#2B2B2B]">{log.eventType}</td>
                  <td className="px-4 py-3 text-xs text-[#4D4D4D]">{log.target}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={log.outcome}
                      tone={log.outcome === 'Blocked' ? 'red' : 'green'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
