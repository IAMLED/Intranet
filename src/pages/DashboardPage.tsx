import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileCheck2,
  FolderLock,
  GitPullRequestArrow,
  Headset,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { canViewDocument } from '../lib/rbac';
import { StatusBadge } from '../components/StatusBadge';

export const DashboardPage: React.FC = () => {
  const {
    currentUser,
    businessUnits,
    announcements,
    acknowledgeAnnouncement,
    documents,
    signingTransactions,
    ramsRequests,
    events,
    tickets,
  } = useWorkplace();

  const activeSbu = businessUnits.find((b) => b.id === currentUser.businessUnitId);
  const visibleDocs = documents.filter((d) =>
    canViewDocument(d, currentUser.role, currentUser.businessUnitId)
  );
  const pendingSignCount = signingTransactions.filter(
    (s) => s.status !== 'completed' && s.status !== 'cancelled'
  ).length;
  const pendingRamsCount = ramsRequests.filter((r) => r.status === 'Pending Approval').length;
  const unreadMandatory = announcements.filter(
    (a) => a.requiresAcknowledgement && !a.acknowledged
  );
  const openTickets = tickets.filter((t) => t.status !== 'Resolved').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#262628] p-6 text-white shadow-sm">
        <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-[#F15A24]/20 blur-2xl" />
        <div className="absolute right-24 -bottom-12 h-36 w-36 rounded-full bg-[#FBBD00]/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F15A24] px-2.5 py-0.5 text-xs font-semibold text-white">
                {activeSbu?.name}
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs text-[#E6E6E6]">
                {currentUser.department} • {currentUser.roleLabel}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back, {currentUser.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-[#E6E6E6]/80">
              Your permission-aware OCI Group Digital Workplace hub for documents, approvals, and
              operations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/rams"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F15A24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#D94A17]"
            >
              Open RAMS
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/signing"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Zoho Sign
              <FileCheck2 className="h-4 w-4" />
            </Link>
            <Link
              to="/support"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              IT Support
              <Headset className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Action Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/rams"
          className="rounded-xl border border-[#E6E6E6] bg-white p-4 transition hover:border-[#F15A24]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4D4D4D] uppercase">RAMS Approvals</span>
            <GitPullRequestArrow className="h-4 w-4 text-[#F15A24]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#2B2B2B]">{pendingRamsCount}</p>
          <p className="mt-1 text-xs text-[#4D4D4D]">Pending delegated action</p>
        </Link>

        <Link
          to="/signing"
          className="rounded-xl border border-[#E6E6E6] bg-white p-4 transition hover:border-[#FBBD00]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4D4D4D] uppercase">Zoho Sign Tasks</span>
            <FileCheck2 className="h-4 w-4 text-[#FBBD00]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#2B2B2B]">{pendingSignCount}</p>
          <p className="mt-1 text-xs text-[#4D4D4D]">In-flight signature workflows</p>
        </Link>

        <Link
          to="/announcements"
          className="rounded-xl border border-[#E6E6E6] bg-white p-4 transition hover:border-[#F15A24]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4D4D4D] uppercase">Mandatory Notices</span>
            <Megaphone className="h-4 w-4 text-[#F15A24]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#2B2B2B]">{unreadMandatory.length}</p>
          <p className="mt-1 text-xs text-[#4D4D4D]">Awaiting your acknowledgement</p>
        </Link>

        <Link
          to="/support"
          className="rounded-xl border border-[#E6E6E6] bg-white p-4 transition hover:border-[#4D4D4D]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4D4D4D] uppercase">Service Desk</span>
            <Headset className="h-4 w-4 text-[#4D4D4D]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#2B2B2B]">{openTickets}</p>
          <p className="mt-1 text-xs text-[#4D4D4D]">Active IT & security tickets</p>
        </Link>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Announcements & Authorised Documents */}
        <div className="space-y-6 lg:col-span-2">
          {/* Announcements */}
          <div className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2B2B2B]">
                Group & SBU Announcements
              </h2>
              <Link
                to="/announcements"
                className="text-xs font-semibold text-[#F15A24] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={ann.priority.toUpperCase()}
                        tone={
                          ann.priority === 'mandatory'
                            ? 'orange'
                            : ann.priority === 'urgent'
                              ? 'gold'
                              : 'gray'
                        }
                      />
                      <span className="text-xs text-[#4D4D4D]">{ann.targetScope}</span>
                    </div>
                    <span className="text-xs text-[#4D4D4D]">{ann.publishedAt}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#2B2B2B]">{ann.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4D4D4D]">{ann.summary}</p>
                  {ann.requiresAcknowledgement && (
                    <div className="mt-3 flex items-center justify-between border-t border-[#E6E6E6] pt-2.5">
                      <span className="text-xs text-[#4D4D4D]">
                        {ann.acknowledged ? 'Read & acknowledged' : 'Acknowledgement required'}
                      </span>
                      {ann.acknowledged ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => acknowledgeAnnouncement(ann.id)}
                          className="rounded-md bg-[#F15A24] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#D94A17]"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Authorised Documents */}
          <div className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderLock className="h-4 w-4 text-[#F15A24]" />
                <h2 className="text-base font-bold text-[#2B2B2B]">
                  Recent Authorised Documents
                </h2>
              </div>
              <Link
                to="/documents"
                className="text-xs font-semibold text-[#F15A24] hover:underline"
              >
                Document Centre
              </Link>
            </div>
            <div className="divide-y divide-[#E6E6E6]">
              {visibleDocs.slice(0, 4).map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#2B2B2B]">{doc.title}</p>
                    <p className="text-xs text-[#4D4D4D]">
                      {doc.bucket} • {doc.currentVersion} • {doc.ownerName}
                    </p>
                  </div>
                  <StatusBadge
                    label={doc.classification}
                    tone={doc.classification === 'Confidential HR' ? 'red' : 'blue'}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Signing & Upcoming Events */}
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2B2B2B]">Zoho Sign Queue</h2>
              <Link
                to="/signing"
                className="text-xs font-semibold text-[#F15A24] hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="space-y-3">
              {signingTransactions.map((tx) => (
                <div key={tx.id} className="rounded-lg border border-[#E6E6E6] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#4D4D4D]">
                      {tx.zohoRequestId}
                    </span>
                    <StatusBadge
                      label={tx.status.replace('_', ' ')}
                      tone={tx.status === 'completed' ? 'green' : 'gold'}
                    />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#2B2B2B]">{tx.title}</p>
                  <p className="mt-1 text-xs text-[#4D4D4D]">Due {tx.dueDate}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E6E6] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#F15A24]" />
                <h2 className="text-base font-bold text-[#2B2B2B]">Upcoming Events</h2>
              </div>
              <Link to="/events" className="text-xs font-semibold text-[#F15A24] hover:underline">
                Calendar
              </Link>
            </div>
            <div className="space-y-3">
              {events.map((evt) => (
                <div key={evt.id} className="rounded-lg border border-[#E6E6E6] p-3">
                  <p className="text-sm font-semibold text-[#2B2B2B]">{evt.title}</p>
                  <p className="mt-1 text-xs text-[#4D4D4D]">
                    {evt.date} • {evt.time}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4D4D4D]">{evt.location}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E6E6] bg-[#FEF0EB]/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#F15A24]" />
              <div>
                <h3 className="text-xs font-bold text-[#2B2B2B] uppercase">
                  Security & Storage Boundary
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4D4D4D]">
                  Use the top-right <strong>Role / SBU Switcher</strong> to verify how RLS and
                  private bucket visibility adapt across all 8 roles.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
