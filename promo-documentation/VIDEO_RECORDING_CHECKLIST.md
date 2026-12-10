# ResolveX — Practical Video Recording Checklist

Use this checklist before and during screen recording to guarantee smooth takes and avoid known UI quirks, permission mismatches, or broken controls.

---

## 1. Environment & Browser Setup

- **Starting URLs:**
  - Local Docker Compose: `http://localhost:3000/` (backend at `http://localhost:8000`)
  - Or Manual Vite Dev: `http://localhost:3000/` (backend `uvicorn app.main:app --port 8000` running)
  - Or Production Deployment (e.g., Vercel frontend + Render backend—verify backend is awake by hitting `/api/v1/health` first, since Render `plan: free` spins down after inactivity).
- **Browser Setup:**
  - Use **1920×1080** (or 1440×900) at **100% zoom**; hide bookmarks bar and extensions.
  - Prepare **3 separate browser profiles (or Incognito + Normal + Edge/Firefox)** because JWT tokens are stored in `localStorage` (`resolvex_token`) per origin:
    1. **Browser Profile 1 — Client User**
    2. **Browser Profile 2 — Organization Owner / Manager**
    3. **Browser Profile 3 — Platform Administrator**
  - Disable browser password-save popups before recording.

---

## 2. Recommended Demo Accounts & Pre-Seeded Data

> **Security Note:** Never display or hardcode real `.env` credentials on screen. Use dedicated demo/staging accounts created specifically for recording.

Prepare these 3 accounts and sample records **before** hitting record:

1. **Platform Administrator Account** (bootstrapped via `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` or promoted via `POST /api/v1/platform/admins`).
2. **Organization Owner Account** (standard user who owns at least 1 **already-approved** organization—so `OrgGuard` grants access—plus optionally 1 **pending** organization ready for the Platform Admin to approve live on camera).
   - **Important:** For a clean registration demo if you record `/register` live, use a password of **at least 12 characters** (frontend says 8, backend requires 12!).
3. **Client Account** (standard user who is already approved in the demo org with 2–3 existing tickets in `open`, `in_progress`, and `resolved` states so the Client Dashboard stat cards and table look populated on camera).
4. **Extra Staff Account** (optional, already a `staff` member of the demo org so the `Assignee` dropdown in `IssueDetailPage` has a realistic colleague to assign tickets to).
5. **Sample Data Check:**
   - Ensure the demo organization has 6–10 realistic issues across `open`, `in_progress`, `resolved`, and `closed` statuses and multiple priorities (`urgent`, `high`, `medium`, `low`) so `OrgDashboardPage`, `IssueDashboardPage`, and `PlatformAdminPage` charts/tables look rich.

---

## 3. Recommended Recording Order

1. `/` (Unauthenticated Landing Page — hero, features, how it works)
2. `/login` → sign in as **Client** → `/home` → `/client/dashboard`
3. `/organizations` → demonstrate **"New Organization"** modal (or show pending org)
4. Profile 3: `/platform-admin/login` → `/platform-admin/dashboard` → Overview charts → `Organization Verification Queue` → `Details` modal → **Approve** pending org
5. Profile 2 (Owner): `/organization/dashboard` → copy Invitation Code (`RX-XXXXXXXX`)
6. Profile 1 (Client): `/organizations` → **Join with Code** → submit code
7. Profile 2 (Owner): `/org/:orgId/members` (or `/organization/dashboard`) → **Approve** Client request
8. Profile 1 (Client): `/client/dashboard` → **+ Raise Ticket** → **View Details** (`/client/tickets/:issueId`)
9. Profile 2 (Owner): `/org/:orgId/issues` → click new ticket → `/org/:orgId/issues/:issueId` → **Assign** → **Start Progress** → **Post Comment** → **Resolve Issue** (with resolution note) → **Close Ticket** → **Activity Trail** tab
10. Profile 1 (Client): Click **Bell Icon** → `/notifications` → click notification → `/client/tickets/:issueId` (now `Closed`, 5/5 green steps)
11. `/` closing shot (Landing Page CTA)

---

## 4. Actions & Controls to AVOID During Recording

Do **not** click or linger on these implemented-but-incomplete / buggy areas during a promotional video:

| Location | Exact Element / Behavior to Avoid | Why (Verified in Code) |
| :--- | :--- | :--- |
| **`/org/:orgId/issues`** (`IssueDashboardPage`) | **Sort By → `"Issue Key"`** | Sends `sort_by=issue_key` which fails backend regex validation (`issue_number` expected) and throws HTTP **422 Error**. |
| **`/org/:orgId/issues`** (`IssueDashboardPage`) | **Sort By direction** (`Date Created Oldest`) | Frontend sends `sort_order`, backend reads `sort_dir`—sort direction does not actually reverse. |
| **`/org/:orgId/issues`** (`IssueDashboardPage`) | **Category filter** (`IT & Network`, `Books`, etc.) | Dropdown values don't match `CreateIssuePage` categories (`IT Support`) and may return 0 rows unless matched exactly in lowercase. |
| **`/org/:orgId/issues`** (`IssueDashboardPage`) | **Row checkboxes** on left of table | Purely visual `<input type="checkbox" />`; clicking them triggers no bulk actions. |
| **`/org/:orgId/issues/:issueId`** (`IssueDetailPage`) | Changing **Assignee** while logged in as **`staff`** | UI shows the `<select>`, but backend `POST .../assign` rejects `staff` with **403 Forbidden**. Always demonstrate assignment as **Owner/Admin/Manager**. |
| **`/org/:orgId/members`** (`MembersPage`) | Opening/managing Members as **`manager`** role | Backend `list_membership_requests` and `PATCH .../members/{id}` exclude `manager` and return **403 Forbidden**. Use **Owner** or **Admin** when recording `/org/:orgId/members`. |
| **`/organization/dashboard`** (`OrgDashboardPage`) | Lingering on `Created On` / `Created By` metadata under `Organization Identity` | `Created On` displays `"Invalid Date"` (backend omits `created_at` in `_org_to_response`), and `Created By` is hardcoded to `"Honey Singh"`. Focus the camera on the **Invitation Code** box and **Copy** button instead. |
| **`/organization/dashboard`** (`OrgDashboardPage`) | Clicking **"Transfer Ownership"** or **"Schedule Archival"** | Uses raw browser `window.prompt` asking for a UUID and `window.confirm`, which look unpolished on a promo video. |
| **`/platform-admin/dashboard`** (`PlatformAdminLayout`) | Clicking sidebar links: `Organizations`, `Platform Users`, `Platform Issues`, `Audit & Activity Logs`, `System Settings`, `Platform Reports` | None of these 6 tabs exist in `PlatformAdminPage`; clicking them silently keeps you on `Overview`. Stick to **Governance Dashboard**, **Organization Verification**, and **Platform Administrators**. |
| **`/platform-admin/dashboard`** (`PlatformAdminPage`) | Clicking **"View Platform Reports"** in Quick Actions | Navigates to `?tab=admins` (Platform Administrators) instead of a reports view. |
| **`/platform-admin/dashboard`** (`PlatformAdminPage`) | Clicking **"Active"** in the Organization Status Donut legend | Sets `statusFilter="active"` instead of `"approved"`, showing an empty queue (`"All verification requests reviewed"`). |
| **`/client/tickets/:issueId` & `/org/:orgId/issues/:issueId`** | Clicking the **Paperclip** icon in the comment box | Intentionally `disabled` (`"Attachments not supported"`). |
| **`/register`** (`RegisterPage`) | Typing an **8–11 character password** | Frontend accepts `≥ 8` chars, but backend rejects `< 12` chars with a `422` validation banner. Always use **12+ characters** if recording signup. |
| **`/profile`** (`ProfilePage`) | Trying to edit name or password | Read-only page by design; explicitly states editing is not exposed by the API. |

---

## 5. Loading States & Visual Notes to Watch Out For

- **Cold-Start Delays:** If recording against Render free tier, hit `/api/v1/health` 30 seconds before recording so you don't capture a 30–60s cold-start spinner (`"Authenticating ResolveX session..."` or `"Preparing your ResolveX home..."`).
- **Toast & Modal Timing:**
  - `PlatformAdminPage` success toasts auto-dismiss after **5 seconds**. Keep your cursor ready if you want the viewer to read `"<Org Name> approved — invitation code provisioned."`
  - `OrgDashboardPage` `"Copied!"` label on the Join Code button resets after **2 seconds**.
- **Notification Polling:** `NotificationDropdown` polls `GET /api/v1/notifications/unread-count` every **30 seconds**. When switching to the Client browser after resolving/commenting on a ticket, **refresh the page** (or wait up to 30s) before recording the bell badge so the unread count is immediately visible.
- **Role Label Mapping:** In `ClientLayout` / `HomePage` / `ProfilePage` / `MembersPage`, the `owner` role is intentionally rendered in the UI as **`Manager`** (and `owner`/`manager` both display as `Manager` on `MembersPage`). Avoid confusing narration by referring to the workspace lead as *"Organization Manager / Owner"*.
- **Create Org Redirect Behavior:** Submitting `"Create Workspace"` on `/organizations` attempts to route to `/org/{newOrgId}/issues`, which immediately bounces through `OrgGuard` to `/client/dashboard` because new orgs start as `pending`. Edit/cut cleanly or open `/organizations` directly to show the `Pending` badge.
