import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
  FolderLock,
  GitPullRequestArrow,
  GraduationCap,
  Headset,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Megaphone,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useWorkplace } from '../context/WorkplaceContext';
import { DEMO_PERSONAS } from '../data/mockWorkplaceData';
import { canAccessAdmin, ROLE_META } from '../lib/rbac';
import { isSupabaseConfigured } from '../lib/supabase';
import type { BusinessUnitId, RoleCode } from '../types/workplace';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number | string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentUser,
    businessUnits,
    authMode,
    switchPersona,
    switchRoleAndSbu,
    logout,
    announcements,
    signingTransactions,
    ramsRequests,
  } = useWorkplace();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);

  const unreadMandatory = announcements.filter(
    (a) => a.requiresAcknowledgement && !a.acknowledged
  ).length;
  const pendingSigns = signingTransactions.filter(
    (s) => s.status === 'sent' || s.status === 'partially_signed' || s.status === 'awaiting_approval'
  ).length;
  const pendingRams = ramsRequests.filter((r) => r.status === 'Pending Approval').length;

  const navGroups: NavGroup[] = [
    {
      title: 'Workspace',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        {
          to: '/announcements',
          label: 'Announcements',
          icon: Megaphone,
          badge: unreadMandatory > 0 ? unreadMandatory : undefined,
        },
        { to: '/events', label: 'Events & Calendar', icon: Calendar },
        { to: '/ideation', label: 'Ideation Hub', icon: Lightbulb },
        { to: '/tracker', label: 'Project Tracker', icon: BarChart3 },
      ],
    },
    {
      title: 'People',
      items: [
        { to: '/directory', label: 'Directory & Org Chart', icon: Users },
        { to: '/learning', label: 'Learning & Dev', icon: GraduationCap },
        { to: '/recognition', label: 'Recognition', icon: Award },
      ],
    },
    {
      title: 'Operations',
      items: [
        { to: '/documents', label: 'Document Centre', icon: FolderLock },
        {
          to: '/rams',
          label: 'Requests & RAMS',
          icon: GitPullRequestArrow,
          badge: pendingRams > 0 ? pendingRams : undefined,
        },
        {
          to: '/signing',
          label: 'Zoho Sign',
          icon: FileCheck2,
          badge: pendingSigns > 0 ? pendingSigns : undefined,
        },
        { to: '/self-service', label: 'Employee Self-Service', icon: UserCheck },
      ],
    },
    {
      title: 'Support',
      items: [
        { to: '/support', label: 'IT Service Desk', icon: Headset },
        { to: '/security-incident', label: 'Security Incident', icon: ShieldAlert },
      ],
    },
  ];

  if (canAccessAdmin(currentUser.role)) {
    navGroups.push({
      title: 'Governance',
      items: [{ to: '/admin', label: 'Admin & Audit Logs', icon: ShieldCheck }],
    });
  }

  const activeSbu = businessUnits.find((b) => b.id === currentUser.businessUnitId);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#262628] text-[#E6E6E6]">
      {/* Logo Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
          {collapsed ? (
            <img
              src="/logos/OCI_group_logo_icon_dark_grey_background.png"
              alt="OCI Group"
              className="h-8 w-8 object-contain"
            />
          ) : (
            <img
              src="/logos/OCI_group_logo_dark_grey_background.png"
              alt="OCI Group Digital Workplace"
              className="h-8 w-auto object-contain"
            />
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-md p-1.5 text-[#E6E6E6]/70 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Environment / Supabase Mode Pill */}
      {!collapsed && (
        <div className="mx-3 mt-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#E6E6E6]">Digital Workplace</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F15A24]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F15A24]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F15A24]" />
              {authMode === 'supabase'
                ? 'Supabase Live'
                : isSupabaseConfigured
                  ? 'Supabase Ready'
                  : 'Placeholder Mode'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#E6E6E6]/60">
            intranet.ocigroupng.com
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-[#E6E6E6]/45 uppercase">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-[#F15A24] text-white shadow-sm'
                          : 'text-[#E6E6E6]/80 hover:bg-[#353538] hover:text-white'
                      }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge !== undefined && (
                      <span className="rounded-full bg-[#FBBD00] px-1.5 py-0.5 text-[10px] font-bold text-[#2B2B2B]">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User & Sign Out */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F15A24] text-xs font-bold text-white">
            {currentUser.avatarInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{currentUser.fullName}</p>
              <p className="truncate text-[11px] text-[#E6E6E6]/65">{currentUser.roleLabel}</p>
            </div>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={logout}
              className="rounded-md p-1.5 text-[#E6E6E6]/60 transition hover:bg-white/10 hover:text-white"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F8FA]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Utility Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E6E6E6] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#4D4D4D] hover:bg-gray-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img
              src="/logos/OCI_group_logo_alt_white_background.png"
              alt="OCI Group"
              className="h-7 w-auto lg:hidden"
            />
            <div className="relative hidden sm:block sm:w-72 md:w-96">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4D4D4D]/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search authorised documents, people, RAMS..."
                className="w-full rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] py-1.5 pr-3 pl-9 text-sm text-[#2B2B2B] placeholder:text-[#4D4D4D]/55 focus:border-[#F15A24] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Active SBU & Role Context Pill + Switcher Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowRoleSwitcher((s) => !s)}
                className="flex items-center gap-2 rounded-lg border border-[#E6E6E6] bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#2B2B2B] transition hover:border-[#F15A24]/50 hover:bg-[#FEF0EB]/50"
                title="Switch Demo Role / SBU to test RBAC & RLS views"
              >
                <span className="h-2 w-2 rounded-full bg-[#F15A24]" />
                <span className="hidden md:inline">{activeSbu?.code}</span>
                <span className="text-[#4D4D4D]">•</span>
                <span>{currentUser.roleLabel}</span>
              </button>

              {showRoleSwitcher && (
                <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-[#E6E6E6] bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-bold tracking-wide text-[#4D4D4D] uppercase">
                      RBAC & SBU Preview Switcher
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowRoleSwitcher(false)}
                      className="rounded p-1 text-[#4D4D4D] hover:bg-gray-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <label className="mb-1 block text-xs font-medium text-[#4D4D4D]">
                    Quick Persona
                  </label>
                  <select
                    value={currentUser.id}
                    onChange={(e) => switchPersona(e.target.value)}
                    className="mb-3 w-full rounded-lg border border-[#E6E6E6] bg-white px-2.5 py-1.5 text-xs text-[#2B2B2B]"
                  >
                    {DEMO_PERSONAS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.roleLabel})
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#4D4D4D]">
                        Role
                      </label>
                      <select
                        value={currentUser.role}
                        onChange={(e) =>
                          switchRoleAndSbu(e.target.value as RoleCode, currentUser.businessUnitId)
                        }
                        className="w-full rounded-lg border border-[#E6E6E6] bg-white px-2 py-1.5 text-xs text-[#2B2B2B]"
                      >
                        {(Object.keys(ROLE_META) as RoleCode[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#4D4D4D]">
                        Business Unit
                      </label>
                      <select
                        value={currentUser.businessUnitId}
                        onChange={(e) =>
                          switchRoleAndSbu(currentUser.role, e.target.value as BusinessUnitId)
                        }
                        className="w-full rounded-lg border border-[#E6E6E6] bg-white px-2 py-1.5 text-xs text-[#2B2B2B]"
                      >
                        {businessUnits.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} — {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#4D4D4D]">
                    {ROLE_META[currentUser.role].summary}
                  </p>
                </div>
              )}
            </div>

            {/* MFA Indicator */}
            <span
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
                currentUser.mfaEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#FBBD00]/50 bg-[#FFF9E6] text-[#9A6700]'
              }`}
            >
              <FileText className="hidden" />
              {currentUser.mfaEnabled ? 'MFA Verified' : 'Standard Auth'}
            </span>

            {/* Notifications */}
            <NavLink
              to="/announcements"
              className="relative rounded-lg border border-[#E6E6E6] p-2 text-[#4D4D4D] transition hover:bg-gray-50"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadMandatory > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F15A24] text-[10px] font-bold text-white">
                  {unreadMandatory}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
};
