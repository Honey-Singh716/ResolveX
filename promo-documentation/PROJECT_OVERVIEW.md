# ResolveX — Project Overview

> **Scope & Verification Note:** This document is derived strictly from direct inspection of the ResolveX codebase (`frontend/`, `backend/`, `docker-compose.yml`, `render.yaml`, `README.md`). Features are explicitly classified by their actual implementation status (**Fully Working**, **Partially Working**, **Static / Mocked**, or **Unimplemented / Broken**).

---

## 1. What Is ResolveX?

**ResolveX** is a multi-tenant issue, ticket, and service-request management SaaS web application. It separates user experiences into three distinct role-scoped portals:

1. **Client Portal** (`/home`, `/client/dashboard`, `/client/tickets/:issueId`, `/organizations`, `/notifications`, `/profile`) — where users register/sign in, join organizations via invitation codes (or submit new organizations for platform review), raise support tickets, track progress timelines, and communicate with organization teams.
2. **Organization Staff Workspace** (`/organization/dashboard`, `/org/:orgId/issues`, `/org/:orgId/issues/:issueId`, `/org/:orgId/members`, `/org/:orgId/issues/new`) — where verified organization owners, admins, managers, and staff triage incoming tickets, assign owners, transition issue statuses (`open` → `in_progress` → `resolved` → `closed`), record mandatory resolution notes, review team membership requests, and manage workspace roles.
3. **Platform Administration Console** (`/platform-admin/login`, `/platform-admin/dashboard`) — a restricted governance portal for platform superadministrators to verify, approve, reject, or suspend organizations, view aggregate platform metrics and monthly registration growth, and manage platform administrator privileges.

---

## 2. What Problem Does It Solve?

Organizations (such as universities, IT departments, property management teams, healthcare, or SaaS support teams) and their clients/students/customers often struggle with fragmented issue reporting (emails, spreadsheets, chat messages) where:
- Tickets lack clear ownership or priority.
- Clients cannot see where their request stands in the resolution lifecycle.
- Multi-organization access leaks data or blurs boundaries between different tenants and roles.
- Unverified organizations can spam a shared platform without governance approval.

ResolveX solves this by enforcing:
- **Multi-tenant data isolation** at the FastAPI API and PostgreSQL/SQLAlchemy query level.
- **Platform-level organization verification** (organizations remain `pending` until a Platform Admin approves them and provisions a permanent `RXO-<YEAR>-<SEQ>` organization code and encrypted `RX-<HEX>` join code).
- **Approval-gated client onboarding** (users submit a join code → request stays `pending` → org staff/admin approves and assigns a role).
- **Controlled ticket lifecycle & auditability** (strict state machine transitions, mandatory resolution notes, optimistic concurrency versioning, and an immutable `issue_activities` audit trail).

---

## 3. Target Users

| Persona | Portal / Access Scope | Key Capabilities |
| :--- | :--- | :--- |
| **End Users / Clients / Students** | Client Portal (`/home`, `/client/dashboard`, `/client/tickets/:issueId`, `/organizations`) | Register, join approved organizations using an invite code, submit tickets with priority/category, track 5-step progress, comment on their own tickets, receive in-app notifications. |
| **Organization Staff** | Organization Workspace (`/organization/dashboard`, `/org/:orgId/issues`, `/org/:orgId/members`) | View org-wide issues, start progress / resolve / close / reopen tickets, comment on tickets, approve/reject client join requests, add client members. |
| **Organization Managers / Admins / Owners** | Organization Workspace (`/organization/dashboard`, `/org/:orgId/issues`, `/org/:orgId/members`) | All staff capabilities plus: assign/reassign tickets, change ticket priority, manage staff/manager roles, view org join code, offer ownership transfer (owner), schedule/cancel 7-day org archival (owner). |
| **Platform Superadministrators** | Platform Admin Console (`/platform-admin/login`, `/platform-admin/dashboard`) | Approve, reject, or suspend organizations; inspect verification metadata; monitor platform metrics and monthly org growth; promote or revoke platform admins. |

---

## 4. Main Features & Implementation Status

### Fully Working Features
- **JWT Authentication & Registration:** User registration (`POST /api/v1/auth/register`), standard login (`POST /api/v1/auth/login`), restricted superadmin login (`POST /api/v1/auth/platform-admin/login`), current-user session hydration (`GET /api/v1/auth/me`), and Argon2 password hashing (`pwdlib[argon2]`).
- **Landing & Marketing Experience:** Public landing page (`/`) with product overview, feature highlights, timeline, and direct CTAs to `/register` and `/login`.
- **Organization Creation & Platform Verification:** Authenticated users can submit a new organization (`POST /api/v1/organizations`) with official domain, website, proof document reference, and contact phone. Platform Admins can review details and approve, reject (with reason), suspend (with reason), or reinstate organizations.
- **Encrypted Join Code & Approval-Gated Onboarding:** Upon approval, the backend provisions a unique `organization_code` (`RXO-YYYY-NNNNN`) and a Fernet-encrypted + SHA-256-hashed `join_code` (`RX-XXXXXXXX`). Clients submit the join code (`POST /api/v1/organizations/join`) and org reviewers approve/reject requests.
- **Client Ticket Raising & Tracking:** Clients raise tickets against approved organizations (`POST /api/v1/organizations/{org_id}/issues`), filter/search their own tickets (`GET /api/v1/issues/mine`), view a 5-stage visual progress bar, read permitted activity history, and reply in ticket conversations.
- **Staff Issue Triage, State Machine & Audit Trail:** Staff/management filter, search, and paginate org issues; assign/reassign members (`POST .../assign`); transition statuses (`open → in_progress → resolved → closed`, and `resolved → in_progress` reopen) with mandatory `resolution_note` on resolve and optimistic concurrency `version` checking; post comments; and inspect chronological `issue_activities`.
- **In-App Notifications:** Server-generated notifications persisted in `notifications` table on assignment, unassignment, status changes, comments, membership approvals/rejections, org verification outcomes, ownership transfers, and archival scheduling. Bell dropdown polls `/notifications/unread-count` every 30 seconds; dedicated `/notifications` page supports All / Unread / Read filters, pagination, mark-read, and mark-all-read.

### Partially Working Features
- **Register Password Validation Mismatch:** Frontend `RegisterPage.tsx` checks `password.length < 8`, while backend `RegisterRequest` enforces `min_length=12`. Passwords of 8–11 characters pass frontend checks and trigger a backend `422` validation error.
- **Organization Issue Queue Sorting & Category Filtering (`IssueDashboardPage.tsx`):**
  - Frontend sends `sort_order` query parameter, but backend expects `sort_dir` (so sort direction is ignored and stays `desc`).
  - Selecting **"Issue Key"** in the Sort By dropdown sends `sort_by=issue_key`, which fails backend regex validation (`created_at|updated_at|priority|status|issue_number`) and returns HTTP `422`.
  - Backend lowercases `category` on both creation (`IssueCreate`) and filtering, while `IssueDashboardPage` dropdown options use title-cased strings like `"IT & Network"`, `"Facilities"`, `"Books"` that do not match `CreateIssuePage` options (`"IT Support"`, `"Facilities & Repairs"`) or free-text categories from `ClientDashboardPage`.
- **Organization Dashboard Metadata (`OrgDashboardPage.tsx`):**
  - `Created By` and `Approved By` values are hardcoded strings (`"Honey Singh"` and `"Platform Admin"`).
  - `Created On` reads `currentOrg.created_at`, which is omitted in backend `_org_to_response()`, causing `Invalid Date` to display in the UI.
- **Team & Join Requests (`MembersPage.tsx`):**
  - Frontend treats `manager` as `isManager`, but backend `list_membership_requests` only permits `("owner", "admin", "staff")` and `update_member_role` only permits `("owner", "admin")`, causing `403` errors for `manager` role users.
  - `OrgLayout.tsx` has two separate sidebar links (`Team & Join Requests` and `Team Roster`) pointing to the same `/org/:orgId/members` route.
- **Issue Detail Assignment (`IssueDetailPage.tsx`):**
  - Frontend shows the Assignee `<select>` to `staff` (`canManageIssues`), while backend `POST .../assign` restricts assignment to `("owner", "admin", "manager")` (returns `403` for `staff`).
- **Platform Admin Console (`PlatformAdminPage.tsx` & `PlatformAdminLayout.tsx`):**
  - Sidebar lists 9 links, but `PlatformAdminPage` only implements 3 tabs (`overview`, `queue`, `admins`). Links for `?tab=orgs`, `?tab=users`, `?tab=issues`, `?tab=activity`, `?tab=settings`, and `?tab=reports` all fall back to the `overview` tab.
  - Clicking `"View Platform Reports"` in Quick Actions navigates to `?tab=admins`.
  - Clicking `"Active"` in the Organization Status donut legend sets `statusFilter="active"` instead of `"approved"`, returning zero rows.
  - `"Recent Platform Activity"` on Overview is derived client-side from `verified_at` on the currently fetched organization list rather than a dedicated audit endpoint.
- **Profile Page (`ProfilePage.tsx`):** Read-only account and membership view; displays an explicit notice that password and profile editing are not exposed by the backend API.

### Static / Mocked Features
- **Landing Hero Dashboard Preview (`HomeHeroPreview.tsx`):** Explicitly documented in code as *"Static product mock. Counts, names, and tickets are design content only."* Shows illustrative metrics (`128`, `36`, `54`, `38`) and sample keys (`RES-101` to `RES-104`) on `/`.

### Unimplemented / Non-Functional UI Elements
- **Bulk Checkboxes (`IssueDashboardPage.tsx`):** Each table row renders an `<input type="checkbox" />` with no state binding or bulk action toolbar.
- **Comment Attachments (`ClientTicketDetailsPage.tsx` & `IssueDetailPage.tsx`):** Paperclip button is permanently `disabled` with tooltip `"Attachments not supported"` / `"Attachments not yet supported"`.
- **Unwired Backend Endpoints (implemented in backend, no UI trigger in frontend):**
  - `GET /api/v1/organizations/discover` (domain-based org discovery)
  - `POST /api/v1/organizations/{org_id}/join-code` (rotate join code) & `DELETE .../join-code` (revoke join code)
  - `POST /api/v1/organizations/{org_id}/ownership-transfer/accept` (accept offered ownership transfer)
  - `POST /api/v1/organizations/{org_id}/archive` (execute archival after 7-day grace period)
- **Unused Legacy Components:** `frontend/src/components/Layout.tsx` and `frontend/src/components/ProtectedRoute.tsx` exist in source but are not routed in `App.tsx`.
- **Orphaned Route:** `/org/:orgId/issues/new` (`CreateIssuePage.tsx`) works when visited directly by URL, but no button or link in the UI navigates to it.

---

## 5. Complete Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19 (`^19.2.8`), TypeScript (`~6.0.2`), Vite (`^8.3.0`), React Router DOM v7 (`^7.18.4`), `lucide-react` icons, custom CSS + inline design tokens |
| **Frontend Testing & Linting** | Vitest (`^5.0.5`), `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `oxlint` |
| **Backend** | Python (3.12 / 3.13), FastAPI, Uvicorn (`uvicorn[standard]`), Pydantic Settings |
| **ORM & Migrations** | SQLAlchemy `>=2.0,<3.0`, Alembic, `psycopg[binary]` (psycopg3 driver) |
| **Security & Crypto** | `PyJWT` (HS256 access tokens), `pwdlib[argon2]` (Argon2 password hashing), `cryptography` (Fernet symmetric encryption for join codes + SHA-256 hashing) |
| **Database** | PostgreSQL (Neon/Supabase in production; `postgres:16-alpine` in Docker Compose; SQLite in-memory with `StaticPool` for pytest) |
| **Testing** | `pytest`, `httpx` (`TestClient`) |
| **Deployment & Hosting** | Frontend: Vercel (`frontend/vercel.json`) or Docker + Nginx (`frontend/Dockerfile`, `frontend/nginx.conf`); Backend: Render (`render.yaml`, `backend/Procfile`, `backend/Dockerfile`) |

---

## 6. Architecture & Communication Flow

```mermaid
flowchart LR
    Browser["User Browser<br/>React 19 + Vite SPA"] -->|"HTTPS JSON + Bearer JWT<br/>VITE_API_BASE_URL (/api/v1)"| API["FastAPI Backend<br/>/api/v1/*"]
    API -->|"Pydantic Validation<br/>& Auth Dependencies"| Auth["JWT (HS256) + Argon2<br/>Role & Tenant Guards"]
    Auth -->|"SQLAlchemy 2.0 ORM<br/>(psycopg3)"| DB[("PostgreSQL Database<br/>users, organizations, memberships,<br/>membership_requests, issues,<br/>comments, issue_activities, notifications")]
    API -->|"Fernet Encrypt/Decrypt<br/>(derived from JWT_SECRET_KEY)"| Codes["Join Codes & Org Codes"]
    Boot["FastAPI Lifespan Startup"] -->|"bootstrap_platform_admin()"| DB
```

- **Frontend → Backend:** `frontend/src/services/api.ts` (`ApiClient`) reads `import.meta.env.VITE_API_BASE_URL` (defaulting to `/api/v1`, proxied by Vite in dev to `http://127.0.0.1:8000`). On every request, it attaches `Authorization: Bearer <token>` from `localStorage` (`resolvex_token`). Any `401` response clears the token and dispatches `window.dispatchEvent(new Event('resolvex:unauthorized'))`.
- **Backend → Database:** `app/db/session.py` creates a SQLAlchemy engine (`pool_pre_ping=True`, `pool_size=5`, `max_overflow=10`) converting `postgres://` or `postgresql://` URLs to `postgresql+psycopg://`.
- **External APIs:** **None.** All features—including authentication, encryption, notifications, charts (custom SVG), and admin analytics—run self-contained inside the FastAPI + PostgreSQL + React stack. Google Fonts (`Fraunces`, `Inter`, `Outfit`, `JetBrains Mono`) are loaded via `<link>` in `frontend/index.html`.
