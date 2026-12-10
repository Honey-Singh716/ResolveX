# ResolveX — Complete Page-by-Page Documentation

This document covers **every page, route, layout shell, guard, and modal** implemented in `frontend/src/App.tsx` and `frontend/src/pages/`.

---

## Route & Guard Summary

| Exact Route | Page / Component | Guard & Layout | Access Rules |
| :--- | :--- | :--- | :--- |
| `/` | `RootRedirect` → `LandingPage` or redirect | Public (if unauthenticated) | Unauthenticated → `LandingPage`; Platform Admin → `/platform-admin/dashboard`; Standard user → `/home` |
| `/login` | `LoginPage` | Public | Standard & admin login form |
| `/register` | `RegisterPage` | Public | New account creation |
| `/platform-admin/login` | `PlatformAdminLoginPage` | Public | Restricted platform superadmin login |
| `/home` | `HomePage` | `ClientGuard` + `ClientLayout` | Any authenticated user |
| `/client` | Redirect | `ClientGuard` + `ClientLayout` | Redirects to `/client/dashboard` |
| `/client/dashboard` | `ClientDashboardPage` | `ClientGuard` + `ClientLayout` | Any authenticated user (shows onboarding gate if 0 approved orgs) |
| `/client/tickets/:issueId` | `ClientTicketDetailsPage` | `ClientGuard` + `ClientLayout` | Authenticated ticket reporter |
| `/organizations` | `OrganizationsPage` | `ClientGuard` + `ClientLayout` | Any authenticated user |
| `/notifications` | `NotificationsPage` | `ClientGuard` + `ClientLayout` | Any authenticated user |
| `/profile` | `ProfilePage` | `ClientGuard` + `ClientLayout` | Any authenticated user |
| `/organization` | Redirect | `OrgGuard` + `OrgLayout` | Redirects to `/organization/dashboard` |
| `/organization/dashboard` | `OrgDashboardPage` | `OrgGuard` + `OrgLayout` | Approved org with role in `owner`, `admin`, `manager`, `staff` (else redirects to `/client/dashboard`) |
| `/org/:orgId` | Redirect | `OrgGuard` + `OrgLayout` | Redirects to `/org/:orgId/issues` |
| `/org/:orgId/issues` | `IssueDashboardPage` | `OrgGuard` + `OrgLayout` | Approved org staff/management for `:orgId` |
| `/org/:orgId/issues/new` | `CreateIssuePage` | `OrgGuard` + `OrgLayout` | Approved org staff/management (direct URL only; no UI link) |
| `/org/:orgId/issues/:issueId` | `IssueDetailPage` | `OrgGuard` + `OrgLayout` | Approved org staff/management for `:orgId` |
| `/org/:orgId/members` | `MembersPage` | `OrgGuard` + `OrgLayout` | Approved org staff/management for `:orgId` |
| `/platform-admin` | Redirect | `PlatformAdminGuard` + `PlatformAdminLayout` | Redirects to `/platform-admin/dashboard` |
| `/platform-admin/dashboard` | `PlatformAdminPage` | `PlatformAdminGuard` + `PlatformAdminLayout` | `user.is_platform_admin === true` (else redirects to `/platform-admin/login` or `/home`) |
| `/platform` | Redirect | Public route wrapper | Redirects to `/platform-admin/dashboard` |
| `*` | `NotFoundPage` | None | Catch-all 404 page |

---

## Global Layout Shells

### A. `ClientLayout` (`frontend/src/components/ClientLayout.tsx`)
Used by `/home`, `/client/dashboard`, `/client/tickets/:issueId`, `/organizations`, `/notifications`, `/profile`.
- **Top Navbar:**
  - Brand logo `"ResolveX Client Portal"` → links to `/home`.
  - Nav links: `Home` (`/home`), `My Dashboard` (`/client/dashboard`), `Organizations` (`/organizations`), `Notifications` (`/notifications`), and conditional `Platform Admin` (`/platform-admin/dashboard` if `user.is_platform_admin`).
  - Right tools: `NotificationDropdown` bell button + User dropdown (`user.full_name`).
- **NotificationDropdown (`frontend/src/components/NotificationDropdown.tsx`):**
  - Polls `GET /api/v1/notifications/unread-count` every 30 seconds.
  - Clicking bell opens a popover fetching `GET /api/v1/notifications?page=1&page_size=5`.
  - Clicking an item marks it read (`PATCH /api/v1/notifications/{id}/read`) and navigates to `n.target_path` (if set), `/org/{currentOrg.id}/issues/{n.issue_id}` (if `issue_id` and `currentOrg`), or `/notifications`.
  - `"View all notifications"` button navigates to `/notifications`.
- **User Dropdown Menu:** Shows user `full_name` & `email`, optional `"Platform Admin"`, `"Notifications"` (`/notifications`), `"Profile"` (`/profile`), and `"Sign Out"` (`logout()` clears `localStorage` `resolvex_token` and navigates to `/login`).

### B. `OrgLayout` (`frontend/src/components/OrgLayout.tsx`)
Used by `/organization/dashboard` and `/org/:orgId/*`.
- **Left Sidebar (`Staff Workspace`):**
  - `Org Dashboard` → `/organization/dashboard`
  - `Issues Queue` → `/org/:orgId/issues`
  - `Team & Join Requests` → `/org/:orgId/members`
  - `Team Roster` → `/org/:orgId/members` *(duplicate destination)*
  - `Transfer Ownership` button → navigates to `/organization/dashboard`
  - `Schedule Archival` button → navigates to `/organization/dashboard`
- **Top Bar:**
  - **Approved Workspaces switcher pill:** Lists approved orgs where user has `owner`, `admin`, `manager`, or `staff` role. Clicking an org calls `selectOrg(org.id)` (persists `resolvex_active_org_id` in `localStorage`) and navigates to `/organization/dashboard`.
  - `"Client Portal"` button → navigates to `/client/dashboard`.
  - `NotificationDropdown` bell + User dropdown (`Client Portal`, optional `Platform Admin`, `Sign Out` → `/login`).

### C. `PlatformAdminLayout` (`frontend/src/components/PlatformAdminLayout.tsx`)
Used by `/platform-admin/dashboard`.
- **Left Collapsible Sidebar:**
  - Collapse/expand toggle button (`64px` vs `240px`).
  - 9 navigation links:
    1. `Governance Dashboard` (`/platform-admin/dashboard`) → works (`overview` tab)
    2. `Organization Verification` (`/platform-admin/dashboard?tab=queue`) with live pending count badge → works (`queue` tab)
    3. `Platform Administrators` (`/platform-admin/dashboard?tab=admins`) → works (`admins` tab)
    4. `Organizations` (`?tab=orgs`), `Platform Users` (`?tab=users`), `Platform Issues` (`?tab=issues`), `Audit & Activity Logs` (`?tab=activity`), `System Settings` (`?tab=settings`), `Platform Reports` (`?tab=reports`) → **Note:** `PlatformAdminPage` does not handle these tab values; clicking any of them displays the `overview` tab.
  - Conditional `"Staff Workspace"` button at bottom if user also belongs to any approved org as staff/management → navigates to `/organization/dashboard`.
- **Top Bar:** `"Platform Governance"` badge, `NotificationDropdown`, `"Superadmin"` badge, User dropdown (`Staff Workspace` if applicable, `Sign Out` → `/platform-admin/login`).

---

## Page-by-Page Specifications

### 1. Landing Page (`LandingPage.tsx`)
- **Route:** `/` (when unauthenticated)
- **Purpose:** Public marketing homepage introducing ResolveX and directing visitors to sign up or log in.
- **What Users See:**
  - Sticky top header with ResolveX logo, anchor links (`Product`, `Features`, `How It Works`), `Login` link, `Get Started` primary button, and mobile `Menu`/`Close` toggle.
  - Hero (`HomeHero.tsx`): Kicker `"Issue & Ticket Management Platform"`, headline `"Turn Issues into Resolutions."`, `Get Started` (`/register`) & `Login` (`/login`) buttons, and a **static product preview mockup** (`HomeHeroPreview.tsx` with illustrative numbers `128 / 36 / 54 / 38` and sample tickets `RES-101`..`RES-104`).
  - `#product` section: 4-step flow (`01 Organization` → `02 Client` → `03 Ticket` → `04 Assignee`) and 3 product cards.
  - `#features` section: 4 feature items (`Multi-Organization`, `Role-Based Access`, `Faster Resolution`, `Actionable Insights`) + team photo (`/landing/features-team.jpg`).
  - `#how-it-works` section: 4-step onboarding timeline.
  - Final CTA band + Footer with anchor and account links.
- **Backend APIs:** None.
- **Failure / Edge States:** None (purely static public page).

### 2. Login Page (`LoginPage.tsx`)
- **Route:** `/login`
- **Purpose:** Authenticate standard users (and also accepts platform admins, redirecting them appropriately).
- **UI Components:** Split-screen `AuthShell` (left workspace photo `/landing/auth-workspace.jpg` + tagline; right auth card).
- **Forms & Actions:**
  - `Work Email` (`#email`), `Password` (`#password` with show/hide eye toggle), `Sign In` submit button.
  - `"Create one"` link → `/register`.
  - `"Platform administrator sign in"` link → `/platform-admin/login`.
- **Backend API & Flow:**
  1. Client check: requires non-empty trimmed email and password.
  2. `POST /api/v1/auth/login` (`{ email, password }`) → returns `{ access_token, token_type, expires_in }`.
  3. Saves JWT in `localStorage` (`resolvex_token`) and calls `GET /api/v1/auth/me`.
- **Navigation / Outcomes:**
  - **Success:** If `user.is_platform_admin` is true → `/platform-admin/dashboard`. Otherwise navigates to original `location.state.from.pathname` (if not `/platform-admin*`) or `/home`.
  - **Failure:** Displays `ErrorAlert` (e.g., `"Incorrect email or password"` on HTTP `401`, or network error message).

### 3. Registration Page (`RegisterPage.tsx`)
- **Route:** `/register`
- **Purpose:** Create a new ResolveX user account and immediately sign in.
- **UI Components:** `AuthShell` + registration card.
- **Forms & Actions:**
  - `Full Name` (`#fullName`), `Work Email` (`#email`), `Password` (`#password`), `Confirm Password` (`#confirmPassword`), `Create Account` button.
  - `"Sign in"` link → `/login`.
- **Backend API & Flow:**
  1. Client validation: `fullName.trim().length >= 2`, email contains `@`, `password.length >= 8` *(mismatch: backend requires `>= 12`)*, `password === confirmPassword`.
  2. `POST /api/v1/auth/register` (`{ full_name, email: lowercase, password }`) → creates row in `users`.
  3. Automatically calls `POST /api/v1/auth/login` + `GET /api/v1/auth/me`.
- **Navigation / Outcomes:**
  - **Success:** Navigates to `/home` (`replace: true`).
  - **Failure:** `409 Conflict` if email already exists (`"An account with this email already exists"`), or `422` if password is 8–11 chars (parsed from `detail` array into `ErrorAlert`).

### 4. Platform Admin Login Page (`PlatformAdminLoginPage.tsx`)
- **Route:** `/platform-admin/login`
- **Purpose:** Dedicated warm-themed login portal for verified platform superadministrators.
- **UI Components:** Top governance header; left branding column with feature highlights and custom SVG `BuildingIllustration`; right card with `"Restricted Access Only"` badge.
- **Forms & Actions:**
  - `Platform Admin Email` (`#admin-email`), `Admin Password` (`#admin-password` with visibility toggle), `"Authenticate Superadmin"` button.
  - `"Return to Client Login"` link → `/login`.
- **Backend API & Flow:**
  - `POST /api/v1/auth/platform-admin/login` → checks credentials AND verifies `user.is_platform_admin === true` server-side, then `GET /api/v1/auth/me`.
- **Navigation / Outcomes:**
  - **Success:** Navigates to `/platform-admin/dashboard`.
  - **Failure:** `401` on invalid credentials; `403` `"Platform administrator privileges required"` if a standard user attempts to log in here.

### 5. Authenticated Home / Command Center (`HomePage.tsx`)
- **Route:** `/home`
- **Purpose:** Post-login command center summarizing the user's onboarding progress, organizations, personal issues, and recent notifications.
- **What Users See:**
  - Hero banner (`Welcome, <First Name>.`) with buttons `"Join an Organization"` and `"Create an Organization"`, plus workspace photo (`/portal/home-workspace.jpg`).
  - `"Getting started"` 3-step progress bar (`Account ready` → `Organization access` → `First request`; width `33%` or `66%`).
  - Two large action cards: `"Join an Organization"` and `"Create an Organization"`.
  - `"My Organizations"` panel: up to 4 orgs with `RoleBadge` / `VerificationBadge` and direct arrow link `/org/:orgId/issues` for staff/management in approved orgs, plus up to 2 pending membership requests.
  - `"My Issue Summary"` panel (shown only when `issues.length > 0`): 4 stat tiles (`Open`, `In progress`, `Resolved`, `Urgent`) + `"View all"` link to `/client/dashboard`.
  - `"Recent Activity"` panel (latest 5 notifications linking to `target_path` or `/notifications`) + `"Need a hand?"` card linking to `/client/dashboard` (if staff) or `/organizations`.
- **Backend APIs:**
  - `GET /api/v1/issues/mine?page=1&page_size=5`
  - `GET /api/v1/organizations/membership-requests/mine`
  - `GET /api/v1/notifications?page=1&page_size=5`
  - (`OrgContext` already fetches `GET /api/v1/organizations?page=1&page_size=100`)
- **Navigation / Actions:** `"Join an Organization"` / `"Create an Organization"` navigate to `/organizations` with `{ state: { open: 'join' | 'create' } }`, auto-opening the corresponding modal.

### 6. Client Dashboard (`ClientDashboardPage.tsx`)
- **Route:** `/client/dashboard`
- **Purpose:** Client-facing ticket portal to raise tickets and filter/track all tickets reported by the current user.
- **What Users See (Two States):**
  1. **Onboarding Gate (`approvedOrgs.length === 0`):** Card `"Choose an organization to get started"` with `"Join Organization by Code"` and `"Request New Organization"` buttons (navigate to `/organizations` with modal state).
  2. **Main Dashboard (`approvedOrgs.length > 0`):**
     - Hero card with `"Raise Ticket"`, `"Join via Code"`, `"Request New Org"` buttons.
     - 4 summary stat cards: `My Raised Tickets`, `Open / Unresolved`, `In Progress`, `Resolved / Closed`.
     - `"My Submitted Tickets"` toolbar: text search (`Search my tickets...`), status `<select>` (`All Statuses`, `Open`, `In Progress`, `Resolved`, `Closed`), organization `<select>`, and `Refresh` icon button.
     - Tickets table showing Title + description snippet, Organization name, `StatusBadge`, `PriorityBadge`, Created date, and `"View Details"` link (`/client/tickets/:issueId`).
- **Modal — `"Raise a New Ticket"`:**
  - Fields: `Organization *` (approved orgs), `Issue Title *`, `Detailed Description *`, `Priority` (`low`/`medium`/`high`/`urgent`), `Category (Optional)` free-text input.
  - Clicking `"Submit Ticket"` calls `POST /api/v1/organizations/{ticketOrgId}/issues`.
  - **Success:** Closes modal, shows green banner `"Ticket submitted successfully!"`, reloads `GET /api/v1/issues/mine`.
  - **Failure:** Displays `ErrorAlert` (note: backend requires `title` min 3 chars, `category` min 2 chars if sent).

### 7. Client Ticket Details (`ClientTicketDetailsPage.tsx`)
- **Route:** `/client/tickets/:issueId`
- **Purpose:** Single-viewport ticket tracking view for the ticket's reporter: status progress bar, conversation thread, metadata, and permitted activity history.
- **What Users See:**
  - `"Back to My Tickets"` link → `/client/dashboard`.
  - Hero card with `issue_key`, status/priority badges, title, organization name, 2-line clamped description, created/updated timestamps, and `/portal/issue-hero.png`.
  - `"Ticket Progress"` card: 5-step timeline (`Raised` → `Assigned` → `In Progress` → `Resolved` → `Closed`).
  - Left column (`Conversation`): scrollable comment bubbles with author name & role pill (`owner` displayed as `Manager`), and bottom reply composer. If `status` is `resolved` or `closed`, composer is replaced with `"This ticket is <status> — replies are no longer accepted."` Paperclip button is permanently `disabled` (`"Attachments not supported"`).
  - Right column: `"Ticket Details"` (Organization, Status, Priority, Created, Last Updated) + `"Permitted Activity History"` timeline.
- **Backend APIs:**
  - `GET /api/v1/issues/mine/{issueId}`
  - `GET /api/v1/issues/mine/{issueId}/comments?page=1&page_size=100`
  - `GET /api/v1/issues/mine/{issueId}/activities?page=1&page_size=100`
  - `POST /api/v1/issues/mine/{issueId}/comments` (returns `201`, appends comment locally, notifies assignee).
- **Failure / Empty State:** If ticket doesn't exist or isn't owned by user, displays `"Ticket Not Found"` empty state with `"Back to My Dashboard"` link.

### 8. Organizations Directory & Onboarding (`OrganizationsPage.tsx`)
- **Route:** `/organizations`
- **Purpose:** Browse user's organizations, join an organization with an invitation code, or submit a new organization for platform verification.
- **What Users See:**
  - Hero banner with `"Join with Code"` and `"New Organization"` buttons.
  - `"My Organizations"` section with pill search input (`Search organizations...`) filtering by name, slug, or industry.
  - Grid of organization cards showing verification status pill (`Approved`, `Pending`, `Rejected`, `Suspended`), role pill (`owner` shown as `Manager`), slug, industry, status notices (e.g., `"Awaiting platform verification"` or `rejection_reason`), and footer `"Enter Workspace"` (navigates to `/org/:orgId/issues` only when `approved`; otherwise shows `"Pending approval"` or `"Unavailable"`).
  - `"Your Join Requests"` list (if `myRequests.length > 0`) showing org name, date, status pill, role pill, and `rejection_reason`.
- **Modals:**
  - **Join Modal (`"Join Organization with Code"`):** Input `Organization Join Code *` (`e.g. RX-D31ABFEE`) → `"Request to Join"` calls `POST /api/v1/organizations/join`. Success shows green banner and refreshes requests/orgs.
  - **Create Org Modal (`"Create New Organization"`):** Inputs `Organization Name *`, `Official Email Domain *`, `Official Website *`, `Proof Document Reference *`, `Contact Phone *`, `Industry / Domain (Optional)`, `Custom Workspace Slug (Optional)` → `"Create Workspace"` calls `POST /api/v1/organizations`.
    - **Quirk on Success:** Refreshes orgs, selects new org, and navigates to `/org/{newOrg.id}/issues`; however, because the new org has `verification_status: 'pending'`, `OrgGuard` immediately redirects the user to `/client/dashboard`!

### 9. Notifications Center (`NotificationsPage.tsx`)
- **Route:** `/notifications`
- **Purpose:** View, filter, mark as read, and navigate from all in-app notifications.
- **UI & Actions:**
  - Hero header with filter pills: `All`, `Unread Only`, `Read`, plus `"Mark All Read"` button (visible when `unreadCount > 0`).
  - Notification cards showing category icon, title, category pill (`Membership`, `Organization`, `Comment`, `Assignment`, `Status Update`), message, timestamp, and `Unread` / `Read` badge.
  - Clicking an `Unread` badge marks that notification read without navigating (`PATCH /api/v1/notifications/{id}/read`).
  - Clicking a navigable card marks it read and navigates to `n.target_path` or `/org/{currentOrg.id}/issues/{n.issue_id}`.
  - Pagination controls (`← Previous`, `Page X of Y`, `Next →`) when `total > 20`.
- **Backend APIs:** `GET /api/v1/notifications`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/{id}/read`, `PATCH /api/v1/notifications/read-all`.

### 10. User Profile (`ProfilePage.tsx`)
- **Route:** `/profile`
- **Purpose:** Read-only overview of the current user's account details and organization memberships.
- **What Users See:**
  - Hero card (`"Your Profile"`) with custom SVG `SupportIllustration`.
  - Account card: avatar icon, `user.full_name`, `user.email`, and note explaining roles cannot be edited from the profile.
  - `"Your Organizations"` card: scrollable list of user's organizations with verification status and role pill (`owner` → `Manager`), plus `"Manage organizations"` button → `/organizations`.
  - `"Security Settings"` card: static notice stating *"Password and profile editing are not exposed by the current backend API."*
- **Backend APIs:** Uses `AuthContext` and `OrgContext` (no dedicated profile-update API).

### 11. Organization Dashboard (`OrgDashboardPage.tsx`)
- **Route:** `/organization/dashboard`
- **Purpose:** Executive workspace overview for organization staff/management: issue stats, invitation code & pending join requests (admins/owners), and recent issues table.
- **What Users See:**
  - Hero card showing org name, role pill, slug, industry, and action buttons:
    - `Issues Queue` (`/org/:orgId/issues`)
    - `Team Roster` (`/org/:orgId/members`)
    - Owner-only (`isOwner`): `Transfer Ownership` (opens `window.prompt` for target member UUID → `POST /organizations/{orgId}/ownership-transfer`) and `Schedule Archival` / `Cancel Archival` (`window.confirm` → `POST`/`DELETE /organizations/{orgId}/deletion-request`).
  - 5 stat cards (computed from first 50 issues returned by `GET /organizations/{orgId}/issues?page=1&page_size=50`): `Total Org Issues`, `Open / Triage`, `In Progress`, `Resolved/Closed`, `Urgent Priority`.
  - **Admin/Owner-only (`isAdmin`) Two-Column Grid:**
    - `Organization Identity`: Shows active `join_code` (`GET /organizations/{orgId}/join-code`), `"Copy"` button, `"Organization Approved"` banner, and 4 metadata cells *(Note: `Created On` displays `"Invalid Date"` because backend `_org_to_response` omits `created_at`; `Created By` and `Approved By` display hardcoded `"Honey Singh"` and `"Platform Admin"`).*
    - `Pending Join Requests`: Lists pending requests with quick approve buttons (`Client`, `Staff`) and reject icon button (`UserX`).
  - `Recent Organization Issues` table (first 10 rows) with `"View All Issues"` link and per-row `"Triage"` link (`/org/:orgId/issues/:issueId`).
- **Backend APIs:** `GET /organizations/{orgId}/issues`, `GET /organizations/{orgId}/join-code`, `GET /organizations/{orgId}/membership-requests`, `POST .../approve`, `POST .../reject`, `POST .../ownership-transfer`, `POST/DELETE .../deletion-request`.

### 12. Issues Queue (`IssueDashboardPage.tsx`)
- **Route:** `/org/:orgId/issues`
- **Purpose:** Paginated, filterable, searchable queue of all issues in the selected organization.
- **What Users See:**
  - Hero banner (`Issues Queue`).
  - 5 live stat cards (fetched via 5 parallel `page_size=1` count requests): `Total Issues`, `Open / Triage`, `In Progress`, `Resolved`, `Urgent`.
  - Filter bar:
    - Search form (`Search by title, description, or issue key...` + `Search` button) *(Note: backend `issues.py` searches `title` and `description` only, not `issue_key`)*.
    - `Status` dropdown (`All Statuses`, `Open`, `In Progress`, `Resolved`, `Closed`).
    - `Priority` dropdown (`All Priorities`, `Urgent`, `High`, `Medium`, `Low`).
    - `Category` dropdown (`All Categories`, `IT & Network`, `Facilities`, `Infrastructure`, `Books`, `General`).
    - `Sort By` dropdown (`Date Created (Newest)`, `Date Created (Oldest)`, `Date Updated`, `Priority (High first)`, `Status`, `Issue Key`) *(Note: `Issue Key` causes HTTP 422 on backend; `sort_order` is ignored by backend `sort_dir`)*.
    - `Clear` button (when filters active) and `Refresh` button.
  - Paginated table (`pageSize = 5`) with non-functional checkbox column, `Key`, `Title`, `Reporter` avatar+name, `Assignee` avatar+name, `StatusPill`, `PriorityPill`, `Category`, `Created On`, and `Actions` (`•••` menu with `"View Details"` and `"Assign / Reassign"` — both navigate to `/org/:orgId/issues/:issueId`). Clicking any row also navigates to `/org/:orgId/issues/:issueId`.

### 13. Issue Detail & Triage (`IssueDetailPage.tsx`)
- **Route:** `/org/:orgId/issues/:issueId`
- **Purpose:** Full staff/management workbench for triaging, assigning, transitioning, commenting on, and auditing a single issue.
- **What Users See:**
  - `"Back to Issues"` link → `/org/:orgId/issues`.
  - Hero card: `issue_key`, status/priority badges, optimistic-locking version pill (`v1`, `v2`, ...), title, category chip, full description, green `Resolution:` box (when resolved/closed), timestamps, and `/portal/issue-hero.png`.
  - **Workflow Action Buttons** (shown when `canManageIssues` = `owner`, `admin`, `manager`, `staff`):
    - When `open`: `"Start Progress"` → `PATCH` status to `in_progress`.
    - When `in_progress`: `"Resolve Issue"` → opens `"Resolve Issue"` modal requiring a non-empty `Resolution Note *` → `"Confirm Resolution"` sets status `resolved`.
    - When `resolved`: `"Close Ticket"` → sets status `closed`; `"Reopen"` (if `canReopen`) → sets status `in_progress`.
    - When `closed`: `"Ticket is closed"` chip.
  - `"Ticket Progress"` 5-step timeline.
  - Left column tabs:
    - `Conversation` (comment bubbles + reply textarea + `"Post Comment"` button + disabled Paperclip button).
    - `Activity Trail` (full chronological audit log from `issue_activities`).
  - Right column:
    - `Ticket Details`: Status, Priority, Category, `Assignee` `<select>` (shown to `canManageIssues`, filtered to staff/management members; triggers `POST .../assign` — note `staff` gets `403` from backend), Reporter, Created, Last Updated.
    - `Recent Activity`: Up to 6 recent audit items + `"View all X events →"` button switching to `Activity Trail` tab.
- **Error Handling:** Detects optimistic concurrency conflict (`409` `"modified by another user"`) and auto-reloads issue state.

### 14. Create Issue Page (`CreateIssuePage.tsx`)
- **Route:** `/org/:orgId/issues/new`
- **Purpose:** Staff/member form to create a new issue with optional immediate assignee selection.
- **Reachability:** **Orphaned route** — no button or link in the app navigates here; accessible only via direct URL.
- **UI & Actions:** Form with `Summary / Title *`, `Category` (`IT Support`, `Facilities & Repairs`, `Hardware & Devices`, `Library Services`, `Security & Access`, `Billing & Operations`, `General Inquiry`), `Priority`, `Assignee (Optional)` dropdown (loaded from `listMembers`), and `Detailed Description`.
- **Submission:** Calls `POST /api/v1/organizations/{orgId}/issues` and navigates to `/org/{orgId}/issues/{newIssue.id}`.

### 15. Team & Memberships (`MembersPage.tsx`)
- **Route:** `/org/:orgId/members`
- **Purpose:** Manage pending join requests, organization staff/managers, and client roster.
- **UI & Sections:**
  - `"Back to Issues"` link → `/org/:orgId/issues`.
  - `"Add Member"` button (for `owner`, `admin`, `manager`, `staff`) → opens `"Add Organization Member"` modal (`User Email *`, `Role` dropdown, `"Add Member"` button calling `POST /organizations/{orgId}/members`).
  - **Pending Join Requests** table (when `requests.length > 0`): Applicant, Email, Submitted date, `Assign Role` dropdown (`Client`, plus `Staff`/`Manager` for `isManager`), `Approve` & `Reject` (`window.prompt` for optional reason) buttons.
  - **Staff & Managers** table: Lists `owner`, `manager`, `admin`, `staff`. Displays `Role` `<select>` (`Manager`/`Staff`) when `canChangeRole` (`isManager && !isSelf && m.role !== 'owner'`), and `Remove` / `Leave` button (`window.confirm` → `DELETE /organizations/{orgId}/members/{userId}`). *(Note: backend restricts role updates and member removal to `owner`/`admin`, so `manager` role receives `403`).*
  - **Clients** table: Read-only list of `client` and `member` users.

### 16. Platform Governance Dashboard (`PlatformAdminPage.tsx`)
- **Route:** `/platform-admin/dashboard` (supports `?tab=overview|queue|admins`)
- **Purpose:** Superadmin control center for organization verification, platform metrics, and admin governance.
- **Header & Tab Bar:**
  - Hero buttons: `"Refresh All"` and `"Promote Admin"`.
  - 3 implemented tabs: `System Overview & Metrics`, `Organization Verification Queue` (with pending count badge), `Platform Administrators (N)`.
- **Tab 1 — System Overview & Metrics (`overview`):**
  - 6 clickable/display metric cards (`Total Organizations`, `Pending Verification`, `Approved & Active`, `Suspended / Rejected`, `Registered Users`, `Platform-wide Issues`).
  - `Organization Growth` SVG line/area chart (`Last 6 Months` / `Last 12 Months` toggle calling `GET /api/v1/platform/growth?months=6|12`).
  - `Organization Status` SVG donut chart with clickable legend (`Active` *(bug: sets filter `'active'`)*, `Pending`, `Suspended`, `Rejected`).
  - Bottom 3-card row: `Verification Queue` preview (up to 4 pending orgs with inline `Approve` / `Reject`), `Recent Platform Activity` (synthesized client-side from org `verified_at`), and `Quick Actions` (`Promote Admin`, `View Platform Reports` *(navigates to `?tab=admins`)*, `Review Queue`).
- **Tab 2 — Organization Verification Queue (`queue`):**
  - Status `<select>` (`All Statuses`, `Pending`, `Approved`, `Suspended`, `Rejected`) + `Refresh` button.
  - Table of organizations (`Organization`, `Industry`, `Status`, `Owner`, `Registered`, `Actions`):
    - `Details` → opens **Org Review Detail Modal** showing domain, website, phone, proof document, member/issue counts, and inline `Approve`/`Reject` if pending.
    - `Pending`: `Approve` (`POST .../approve`), `Reject` (opens reason modal, `minLength=10` on textarea → `POST .../reject`).
    - `Approved`: `Suspend` (opens reason modal → `POST .../suspend`).
    - `Suspended`: `Reinstate` (calls `POST .../approve`).
  - Pagination (`PAGE_SIZE = 20`).
- **Tab 3 — Platform Administrators (`admins`):**
  - Roster table showing Administrator, Email, `Platform Admin` badge, Active/Inactive badge, Member Since, and `Revoke` button (`DELETE /api/v1/platform/admins/{userId}`, disabled for self or last remaining admin).
  - **Promote Admin Modal:** Input `User Email Address` → `"Promote Admin"` (`POST /api/v1/platform/admins`).

### 17. 404 Not Found Page (`NotFoundPage.tsx`)
- **Route:** `*` (any unmatched URL)
- **What Users See:** `"404 — Page Not Found"` message and `"Return to Workspaces"` button linking to `/organizations`.
