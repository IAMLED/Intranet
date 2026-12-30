# OCI Group Digital Workplace — Milestone Progress

**Last Updated:** 2026-12-30  
**PRD Reference:** OCI Group Digital Workplace PRD v1.1 (16 December 2026)  
**Supabase Project:** `fhdovugiwtsfbrxfhapn`

---

## Summary Status

| Milestone | Title | Status | Notes |
| :--- | :--- | :--- | :--- |
| **0** | Discovery & Architecture | **Completed** | 6 SBUs & 4 Group departments confirmed; 8-role RBAC, 6 private Storage buckets, and Supabase project configured. |
| **1** | Platform Foundation | **Completed** | React + Vite + Tailwind app with OCI brand theme; admin-only provisioning (`admin-create-user`); forced password change & TOTP MFA gate; `profiles`, RLS, and `audit_logs`; Super Admin provisioned (`Emmanuel Lebura`). |
| **2** | Dashboard & Communications | **Completed** | Personalised role-aware Dashboard, live `announcements` & `announcement_acknowledgements`, and Announcement Composer for authorised communicators. |
| **3** | Employee Directory | **Completed** | Live Directory & Org Chart backed by `public.profiles` and `public.business_units` across all 6 SBUs and Group HQ. |
| **4** | Document Centre & Supabase Storage | **Completed** | 6 private buckets + Storage RLS; real file upload to `temporary-uploads`; `promote-document` Edge Function (size/extension/magic-byte check + promotion); immutable `document_versions`, `document_reviews`, `document_access_events`, and 60s signed URLs. |
| **5** | Employee Self-Service | **In Progress** | Form UI & live `self_service_requests` insert wired; pending live request list query and HR Admin review queue. |
| **6** | Zoho Sign Integration | **In Progress** | `signing_transactions` / `signing_artifacts` schema, RLS, and UI wired; pending Zoho Sign OAuth/API & idempotent webhook Edge Functions. |
| **7** | OCI RAMS Integration | **In Progress** | `rams_references` schema, live read, and deep-link UI wired; pending RAMS API contract & sync Edge Function. |
| **8** | IT Service Desk & Learning | **In Progress** | Live inserts into `service_tickets` and restricted `security_incidents`, plus L&D UI; pending live ticket reads, IT triage UI, and `training_completions` persistence. |
| **9** | Events, Recognition & Reporting | **In Progress** | Live `events`, `event_registrations`, and `recognition_items` reads; pending recognition moderation, management dashboards, and audited exports. |
| **10** | Security, UAT & Rollout | **Pending** | Pending cross-SBU/role RLS penetration tests, WCAG 2.2 AA audit, backup/restore verification, and pilot rollout. |
| **11** | Ideation Hub | **Completed** | Employees post SBU-scoped or Group-wide ideas; SBU ideas isolated via RLS; validation & implementation approval workflow. |
| **12** | 2026 Strategy Project Tracker | **Completed** | Built from the 2026 Strategy Implementation Tracker Excel template with P1/P2/P3 & On-track/Late-start/Too-long formulas; SBU-isolated with full cross-SBU visibility for the Group Strategic Lead. |

---

## Completed Milestone Log

### Milestone 0 — Discovery & Architecture
- Confirmed **6 SBUs**: `Oceanklass Solutions Limited`, `OCI Travels & Tourism`, `OCI Homes & Properties`, `Timpher International Services`, `Timpher Agro Allied & Farm`, `Imperial Hospitality & Ferry Services`.
- Confirmed **4 Group-Level Departments**: `Administration and Procurement`, `Human Resources`, `Strategic Management`, `Finance`.
- Extracted OCI Group brand palette (`#F15A24`, `#FBBD00`, `#4D4D4D`, `#E6E6E6`) and logo assets into `public/logos/`.

### Milestone 1 — Platform Foundation
- Built React + TypeScript + Vite + Tailwind CSS v4 shell (`src/components/AppShell.tsx`).
- Created core schema, RLS policies, and seed migrations (`supabase/migrations/202612180001`–`202612180004`).
- Disabled public self-signup (`src/pages/LoginPage.tsx`); added admin user-provisioning Edge Function (`supabase/functions/admin-create-user/index.ts`) and forced temporary password change + TOTP MFA gate (`src/pages/OnboardingSecurityGate.tsx`).
- Provisioned Super Admin account (`supabase/provision_emmanuel_superadmin.sql`).

### Milestone 2 — Dashboard & Communications
- Implemented role-aware KPI & action dashboard (`src/pages/DashboardPage.tsx`).
- Implemented live targeted announcements, read acknowledgements, and Announcement Composer (`src/pages/DirectoryAndCommsPages.tsx`).

### Milestone 3 — Employee Directory & Org Structure
- Wired live `profiles` directory queries, SBU/keyword filtering, and reporting-line Org Chart view (`src/pages/DirectoryAndCommsPages.tsx`).

### Milestone 4 — Document Centre & Private Supabase Storage
- Added `documents` update, `document_reviews`, and `document_access_events` RLS policies (`supabase/migrations/202612300001_m4_document_pipeline.sql`).
- Created `promote-document` Edge Function (`supabase/functions/promote-document/index.ts`) for `temporary-uploads` validation, magic-byte inspection, and promotion to `group-documents`, `sbu-documents`, or `hr-confidential`.
- Wired real file upload with SHA-256 checksums, immutable version history, reviewer approval/publish controls, and 60s signed URL access logging (`src/pages/DocumentsPage.tsx`, `src/context/WorkplaceContext.tsx`).

### Milestone 11 — Ideation Hub
- Created `public.ideas` table and SBU/Group-wide RLS policies (`supabase/migrations/202612300002_m11_m12_ideation_and_tracker.sql`).
- Built `src/pages/IdeationPage.tsx` with SBU-only vs Group-wide posting, upvote support, and validation/approval workflow (`submitted` → `under_validation` → `approved_for_implementation` / `implemented` / `rejected`).

### Milestone 12 — 2026 Strategy Implementation Project Tracker
- Created `public.strategy_tracker_items` table and `is_strategic_lead` flag + `is_group_strategic_lead()` RLS helper (`supabase/migrations/202612300002_m11_m12_ideation_and_tracker.sql`).
- Built `src/pages/ProjectTrackerPage.tsx` matching the 2026 OCI Group Strategy Implementation Tracker Excel template (hierarchy, responsible officers, auto-computed Length, P1/P2/P3 prioritization, Start/End/Duration compliance trackers, SBU isolation, and cross-SBU Strategic Lead view).
