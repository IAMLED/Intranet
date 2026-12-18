import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Network,
  Phone,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { StatusBadge } from '../components/StatusBadge';
import type { Announcement } from '../types/workplace';

export const AnnouncementsPage: React.FC = () => {
  const {
    currentUser,
    businessUnits,
    announcements,
    publishAnnouncement,
    acknowledgeAnnouncement,
  } = useWorkplace();
  const [filter, setFilter] = useState<'all' | 'mandatory' | 'urgent'>('all');
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<Announcement['priority']>('normal');
  const [targetScope, setTargetScope] = useState('All Employees');
  const [requiresAck, setRequiresAck] = useState(false);

  const canPublish = [
    'super_admin',
    'group_executive',
    'sbu_admin',
    'dept_admin',
    'hr_admin',
  ].includes(currentUser.role);

  const filtered = announcements.filter((a) =>
    filter === 'all' ? true : a.priority === filter
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    await publishAnnouncement({
      title: title.trim(),
      summary: summary.trim(),
      body: body.trim() || summary.trim(),
      priority,
      targetScope,
      requiresAcknowledgement: requiresAck,
    });
    setTitle('');
    setSummary('');
    setBody('');
    setShowComposer(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Internal Communications</h1>
          <p className="text-sm text-[#4D4D4D]">
            Targeted Group and SBU announcements with readership and acknowledgement tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 rounded-lg border border-[#E6E6E6] bg-white p-1">
            {(['all', 'mandatory', 'urgent'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? 'bg-[#F15A24] text-white'
                    : 'text-[#4D4D4D] hover:bg-gray-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          {canPublish && (
            <button
              type="button"
              onClick={() => setShowComposer((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F15A24] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#D94A17]"
            >
              <Plus className="h-3.5 w-3.5" />
              Publish Notice
            </button>
          )}
        </div>
      </div>

      {showComposer && canPublish && (
        <form
          onSubmit={handlePublish}
          className="space-y-3 rounded-xl border border-[#F15A24]/30 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-bold text-[#2B2B2B]">Compose Targeted Announcement</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              required
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm md:col-span-2 focus:border-[#F15A24] focus:outline-none"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Announcement['priority'])}
              className="rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm"
            >
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
              <option value="mandatory">Mandatory</option>
            </select>
          </div>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Short summary..."
            required
            className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Full announcement body..."
            rows={3}
            className="w-full rounded-lg border border-[#E6E6E6] px-3 py-2 text-sm focus:border-[#F15A24] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <select
                value={targetScope}
                onChange={(e) => setTargetScope(e.target.value)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs"
              >
                <option value="All Employees">All Employees</option>
                {businessUnits.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-xs text-[#4D4D4D]">
                <input
                  type="checkbox"
                  checked={requiresAck}
                  onChange={(e) => setRequiresAck(e.target.checked)}
                />
                Require read acknowledgement
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="rounded-lg border border-[#E6E6E6] px-3 py-1.5 text-xs font-semibold text-[#4D4D4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F15A24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#D94A17]"
              >
                Publish
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {filtered.map((ann) => (
          <article key={ann.id} className="rounded-xl border border-[#E6E6E6] bg-white p-6">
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
                <span className="text-xs font-medium text-[#4D4D4D]">
                  Audience: {ann.targetScope}
                </span>
              </div>
              <span className="text-xs text-[#4D4D4D]">
                Published {ann.publishedAt} • Expires {ann.expiresAt}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#2B2B2B]">{ann.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4D4D4D]">{ann.body}</p>
            {ann.attachmentName && (
              <p className="mt-3 inline-block rounded-md bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#2B2B2B]">
                Attachment: {ann.attachmentName}
              </p>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-[#E6E6E6] pt-3">
              <span className="text-xs text-[#4D4D4D]">By {ann.author}</span>
              {ann.requiresAcknowledgement && (
                <div>
                  {ann.acknowledged ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Acknowledged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => acknowledgeAnnouncement(ann.id)}
                      className="rounded-lg bg-[#F15A24] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#D94A17]"
                    >
                      Mark as Read & Acknowledge
                    </button>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export const DirectoryPage: React.FC = () => {
  const { businessUnits, directoryEmployees } = useWorkplace();
  const [search, setSearch] = useState('');
  const [sbuFilter, setSbuFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'org'>('grid');

  const filtered = directoryEmployees.filter((emp) => {
    const matchesSbu = sbuFilter === 'all' || emp.businessUnitId === sbuFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      emp.fullName.toLowerCase().includes(q) ||
      emp.jobTitle.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q);
    return matchesSbu && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">Employee Directory & Org Structure</h1>
          <p className="text-sm text-[#4D4D4D]">
            Search across OCI Group&apos;s six business units and Group departments. Personal contact
            details remain hidden by privacy policy.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-lg border border-[#E6E6E6] bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'grid' ? 'bg-[#F15A24] text-white' : 'text-[#4D4D4D] hover:bg-gray-100'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Directory
          </button>
          <button
            type="button"
            onClick={() => setViewMode('org')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'org' ? 'bg-[#F15A24] text-white' : 'text-[#4D4D4D] hover:bg-gray-100'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Org Chart
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-[#E6E6E6] bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4D4D4D]/60" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, job title, or department..."
            className="w-full rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] py-2 pr-3 pl-9 text-sm focus:border-[#F15A24] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={sbuFilter}
          onChange={(e) => setSbuFilter(e.target.value)}
          className="rounded-lg border border-[#E6E6E6] bg-white px-3 py-2 text-sm text-[#2B2B2B]"
        >
          <option value="all">All Business Units</option>
          {businessUnits.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((emp) => {
            const sbu = businessUnits.find((b) => b.id === emp.businessUnitId);
            return (
              <div key={emp.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#262628] text-sm font-bold text-white">
                    {emp.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-[#2B2B2B]">{emp.fullName}</h3>
                    <p className="text-xs font-medium text-[#F15A24]">{emp.jobTitle}</p>
                    <p className="mt-0.5 text-xs text-[#4D4D4D]">{emp.department}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[#E6E6E6] pt-3 text-xs text-[#4D4D4D]">
                  <p className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-[#4D4D4D]/70" />
                    <span>{sbu?.name}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#4D4D4D]/70" />
                    <span className="truncate">{emp.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#4D4D4D]/70" />
                    <span>{emp.workPhone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#4D4D4D]/70" />
                    <span>{emp.location}</span>
                  </p>
                  {emp.managerName && (
                    <p className="flex items-center gap-2">
                      <Network className="h-3.5 w-3.5 text-[#F15A24]" />
                      <span>Reports to: {emp.managerName}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {businessUnits
            .filter((b) => sbuFilter === 'all' || b.id === sbuFilter)
            .map((unit) => {
              const members = filtered.filter((e) => e.businessUnitId === unit.id);
              if (members.length === 0) return null;
              return (
                <div key={unit.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E6E6E6] pb-3">
                    <div>
                      <span className="text-xs font-bold text-[#F15A24]">{unit.code}</span>
                      <h2 className="text-base font-bold text-[#2B2B2B]">{unit.name}</h2>
                    </div>
                    <span className="text-xs text-[#4D4D4D]">{members.length} listed</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {members.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] p-3.5"
                      >
                        <p className="text-sm font-bold text-[#2B2B2B]">{m.fullName}</p>
                        <p className="text-xs font-medium text-[#F15A24]">{m.jobTitle}</p>
                        <p className="mt-1 text-xs text-[#4D4D4D]">{m.department}</p>
                        {m.managerName && (
                          <p className="mt-2 border-t border-[#E6E6E6] pt-1.5 text-[11px] text-[#4D4D4D]">
                            Reports to: <strong>{m.managerName}</strong>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};
