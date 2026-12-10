# ResolveX — Complete End-to-End User Workflows

Every workflow below traces the exact implemented paths, routes, button labels, backend API calls, database mutations, and final UI results.

---

## Workflow A: New User Registration & Onboarding

```
/ (LandingPage)
  → Click "Get Started"
  → /register (RegisterPage)
  → Fill Full Name, Work Email, Password (use ≥12 chars!), Confirm Password & click "Create Account"
  → POST /api/v1/auth/register + POST /api/v1/auth/login + GET /api/v1/auth/me
  → /home (HomePage)
```

**Step-by-Step:**
1. Visitor opens `/` (`LandingPage.tsx`) and clicks **"Get Started"** (in navbar, hero, or final CTA).
2. Browser navigates to `/register` (`RegisterPage.tsx`).
3. User enters `Full Name`, `Work Email`, `Password`, and `Confirm Password`, then clicks **"Create Account"**.
4. Frontend validates name (`≥ 2` chars), email (`@`), password (`≥ 8` chars in UI — **use 12+ characters** to satisfy backend `RegisterRequest` `min_length=12`), and confirmation match.
5. Backend (`POST /api/v1/auth/register`) normalizes email to lowercase, hashes password with Argon2, inserts row into `users` (`is_active=True`, `is_platform_admin=False`), and returns `201 Created`.
6. Frontend immediately calls `POST /api/v1/auth/login` (receives HS256 JWT), stores it in `localStorage` (`resolvex_token`), and calls `GET /api/v1/auth/me`.
7. **Result:** User lands on `/home` (`HomePage.tsx`) showing `"Welcome, <First Name>."`, 33% onboarding progress, and `"Join an Organization"` / `"Create an Organization"` cards.

---

## Workflow B: Standard Login & Role-Based Redirect

```
/login (LoginPage)
  → Enter Work Email & Password → Click "Sign In"
  → POST /api/v1/auth/login + GET /api/v1/auth/me
  → Branch:
      - If is_platform_admin == true  → /platform-admin/dashboard
      - If is_platform_admin == false → /home (or prior intended non-admin route)
```

**Step-by-Step:**
1. User opens `/login` (directly or via `"Login"` on `/`, or redirected by `ClientGuard`/`OrgGuard` when unauthenticated).
2. User enters `Work Email` and `Password` and clicks **"Sign In"**.
3. Backend (`POST /api/v1/auth/login`) verifies email, `user.is_active`, and Argon2 hash, issuing a 30-minute JWT (`ACCESS_TOKEN_EXPIRE_MINUTES`).
4. Frontend fetches `GET /api/v1/auth/me` and `OrgContext` fetches `GET /api/v1/organizations?page=1&page_size=100`.
5. **Result:** Platform admins redirect to `/platform-admin/dashboard`; all other users redirect to `/home`.

---

## Workflow C: Creating an Organization & Platform Admin Approval

### Part 1: Requester Submits Organization
```
/home → Click "Create an Organization" → /organizations (Create Modal auto-opens)
  → Fill Name, Email Domain, Website, Proof Document Reference, Phone, Industry, Slug
  → Click "Create Workspace" → POST /api/v1/organizations
  → (Guard intercepts pending org) → /client/dashboard (Onboarding Gate)
```

1. From `/home` (or `/organizations` via **"New Organization"**), user opens the **"Create New Organization"** modal.
2. User fills required verification fields (`Name`, `Official Email Domain` e.g. `acme.edu`, `Official Website` e.g. `https://acme.edu`, `Proof Document Reference`, `Contact Phone`) and optional `Industry` / `Slug`.
3. Clicking **"Create Workspace"** sends `POST /api/v1/organizations`.
4. Backend creates `Organization` (`verification_status='pending'`, `domain_verification_status='pending'`) and `Membership` (`role='owner'`) in one transaction.
5. Frontend calls `navigate('/org/' + newOrg.id + '/issues')`, which triggers `OrgGuard`: since `verification_status` is `'pending'`, `OrgGuard` redirects to `/client/dashboard` (if the user has no other approved orgs, they see the `"Choose an organization to get started"` gate; on `/organizations` and `/home`, the new org appears with a yellow `Pending` badge).

### Part 2: Platform Admin Verifies & Approves
```
/platform-admin/login → Enter Admin Email & Password → Click "Authenticate Superadmin"
  → /platform-admin/dashboard → Click "Organization Verification Queue" tab (or inline Approve)
  → Click "Details" (optional) → Click "Approve" → POST /api/v1/platform/organizations/{org_id}/approve
  → Org becomes "approved", codes provisioned, Owner notified
```

1. Superadmin signs in at `/platform-admin/login` (`POST /api/v1/auth/platform-admin/login`).
2. On `/platform-admin/dashboard`, admin views `Verification Queue` on Overview or opens the `Organization Verification Queue` tab (`?tab=queue`).
3. Admin can click **"Details"** to inspect email domain, website, phone, proof reference, and owner info, then click **"Approve"** (or **"Reject"** with a ≥10-character reason).
4. Backend (`POST /api/v1/platform/organizations/{org_id}/approve`):
   - Locks the org row (`WITH FOR UPDATE`).
   - Sets `verification_status='approved'`, `domain_verification_status='verified'`, `verified_at`, `verified_by`.
   - Generates permanent `organization_code` (`RXO-YYYY-NNNNN`) and `join_code` (`RX-XXXXXXXX`), storing SHA-256 hash + Fernet encrypted value.
   - Inserts `"Organization Approved"` notification for all `owner` members.
5. **Result:** The organization owner can now access `/organization/dashboard`, view the Invitation Code, and manage the organization workspace.

---

## Workflow D: Client Onboarding via Invitation Code

```
Owner on /organization/dashboard → Copies Invitation Code (RX-XXXXXXXX)
  → Client on /home or /organizations → Clicks "Join with Code" / "Join an Organization"
  → Enters code → Clicks "Request to Join" → POST /api/v1/organizations/join
  → Org Admin/Owner/Staff on /organization/dashboard or /org/:orgId/members
  → Clicks "Approve" (assigns Client/Staff/Manager) → POST .../membership-requests/{id}/approve
  → Client gains membership & receives "Membership Approved" notification
```

1. **Owner/Admin shares code:** On `/organization/dashboard`, the `Organization Identity` panel fetches `GET /api/v1/organizations/{orgId}/join-code` and displays the decrypted `RX-XXXXXXXX` code with a **"Copy"** button.
2. **Client requests access:** Client opens `/organizations` (or clicks **"Join an Organization"** on `/home`), opens `"Join Organization with Code"`, pastes the code, and clicks **"Request to Join"**.
3. Backend (`POST /api/v1/organizations/join`) hashes the code with SHA-256, matches the active approved organization, creates a `MembershipRequest` (`status='pending'`, `role='client'`), and notifies `staff` members of that org.
4. **Admin/Staff approves:** On `/organization/dashboard` (under `Pending Join Requests` for owners/admins) or `/org/:orgId/members` (for owners/admins/staff), reviewer selects a role (`Client`, or `Staff`/`Manager` for admins/owners) and clicks **"Approve"**.
5. Backend creates the `Membership` row, updates `MembershipRequest.status='approved'`, and creates a `"Membership Approved"` notification for the requester.
6. **Result:** Client now sees the organization in `/organizations` and can raise tickets on `/client/dashboard`.

---

## Workflow E: Client Raises a Ticket & Tracks Progress

```
/client/dashboard → Click "+ Raise Ticket" → Modal opens
  → Select Organization, Title, Description, Priority, Category → Click "Submit Ticket"
  → POST /api/v1/organizations/{org_id}/issues
  → Table updates → Click "View Details" → /client/tickets/:issueId
```

1. Client navigates to `/client/dashboard` (via navbar `"My Dashboard"`).
2. Clicks **"+ Raise Ticket"** to open the `"Raise a New Ticket"` modal.
3. Selects an approved `Organization *`, enters `Issue Title *`, `Detailed Description *`, `Priority`, and optional `Category`, then clicks **"Submit Ticket"**.
4. Backend (`POST /api/v1/organizations/{org_id}/issues`) verifies membership, computes the next sequential `issue_number` and `issue_key` (e.g., `ACME-1`), sets `status='open'` and `reporter_id=current_user.id`, and saves the issue.
5. Client sees `"Ticket submitted successfully!"` and the new row in `"My Submitted Tickets"`.
6. Client clicks **"View Details"** → navigates to `/client/tickets/:issueId` (`ClientTicketDetailsPage`), showing the 5-step progress bar (`Raised` and `Assigned` highlighted for `open`), Conversation thread, Ticket Details, and Permitted Activity History.
7. Client can post follow-up comments via `"Send"` (`POST /api/v1/issues/mine/{issueId}/comments`) while status is `open` or `in_progress`.

---

## Workflow F: Staff Triage, Assignment, Status Lifecycle & Resolution

```
/organization/dashboard or /org/:orgId/issues
  → Click "Triage" or issue row → /org/:orgId/issues/:issueId (IssueDetailPage)
  → Select Assignee (Owner/Admin/Manager) → POST .../assign
  → Click "Start Progress" → PATCH .../issues/{id} (status='in_progress')
  → Post Comment → POST .../comments
  → Click "Resolve Issue" → Enter mandatory Resolution Note → Click "Confirm Resolution"
  → Click "Close Ticket" (or "Reopen") → PATCH .../issues/{id}
```

1. Organization owner/admin/manager/staff enters **Staff Workspace** (via `"Enter Workspace"` on `/organizations` or arrow icon on `/home`).
2. Opens `/org/:orgId/issues` (`IssueDashboardPage`) to search/filter issues by status, priority, or category, or clicks **"Triage"** on `/organization/dashboard`.
3. Clicks a ticket row to open `/org/:orgId/issues/:issueId` (`IssueDetailPage`).
4. **Assign Owner (Owner/Admin/Manager):** Changes the `Assignee` dropdown in `Ticket Details` → triggers `POST /api/v1/organizations/{orgId}/issues/{issueId}/assign`. Backend validates assignee membership, logs `assignment_change` in `issue_activities`, increments `version`, and sends `issue_assigned` notification.
5. **Start Progress:** Clicks **"Start Progress"** → `PATCH` with `{ status: 'in_progress', version }` → logs `status_change`, increments `version`, notifies reporter/assignee/management.
6. **Communicate:** Types reply in `Conversation` tab and clicks **"Post Comment"** → `POST .../comments` → notifies reporter/assignee with `target_path: "/client/tickets/{issue_id}"` for the reporter.
7. **Resolve with Mandatory Note:** Clicks **"Resolve Issue"** → modal prompts for `Resolution Note *` → clicks **"Confirm Resolution"** → `PATCH` with `{ status: 'resolved', resolution_note, version }` → backend enforces non-empty note, stores `issue.resolution_note`, logs `status_change` with `details=resolution_note`, notifies reporter/assignee/management.
8. **Close or Reopen:**
   - Clicks **"Close Ticket"** → `PATCH` `{ status: 'closed', version }` (locks client comment composer).
   - Or clicks **"Reopen"** → `PATCH` `{ status: 'in_progress', version }` (allowed from `resolved` status only).

---

## Workflow G: Team & Role Management

```
/org/:orgId/members (MembersPage)
  → Click "Add Member" → Enter Email & Role → Click "Add Member" → POST .../members
  → Change Staff/Manager Role dropdown → PATCH .../members/{user_id}
  → Click "Remove" / "Leave" → Confirm dialog → DELETE .../members/{user_id}
```

- **Add Existing User:** Owner/Admin/Manager/Staff clicks **"Add Member"**, enters registered user's email and selects an allowed role (`staff`/`manager` for admins/owners, `client` for staff), and submits `POST /api/v1/organizations/{orgId}/members`.
- **Update Role:** Owner/Admin changes a non-owner member's role dropdown between `Manager` and `Staff` (`PATCH /api/v1/organizations/{orgId}/members/{user_id}`).
- **Remove or Leave:** Owner/Admin clicks **"Remove"** (cannot remove last owner; admins cannot remove owners/admins), or a member clicks **"Leave"** (`DELETE`), redirecting to `/organizations` on self-removal.

---

## Workflow H: Notifications, Profile & Sign Out

- **Notifications (`/notifications` or Bell Icon):**
  ```
  Any Authenticated Page → Click Bell Icon → Popover loads 5 latest notifications
    → Click item → PATCH .../notifications/{id}/read → Navigates to target ticket/page
    OR Click "View all notifications" → /notifications → Filter (All / Unread Only / Read) or "Mark All Read"
  ```
- **Profile (`/profile`):**
  ```
  Client Navbar → Click User Avatar/Name → Click "Profile" → /profile
    → View Name, Email, Organization Memberships → Click "Manage organizations" → /organizations
  ```
- **Sign Out:**
  ```
  User Dropdown (ClientLayout / OrgLayout / PlatformAdminLayout) → Click "Sign Out"
    → Clears localStorage 'resolvex_token' & AuthContext user state
    → Redirects to /login (or /platform-admin/login from PlatformAdminLayout)
  ```
