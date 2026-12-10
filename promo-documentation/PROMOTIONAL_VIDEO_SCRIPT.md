# ResolveX — Promotional Video Script & Scene Plan

**Target Runtime:** ~3.5–4.5 minutes  
**Tone:** Crisp, modern SaaS product walkthrough—showing real screens, real data transitions, and clear multi-role value (Client → Organization Team → Platform Governance).

---

## Scene 1: Opening / Product Introduction
- **Screen / Route:** `/` (`LandingPage`)
- **Visual Action:** Start on the top hero section showing `"Turn Issues into Resolutions."` and the right-hand `HomeHeroPreview` interface card. Slowly scroll down through `#product` (`01 Organization → 02 Client → 03 Ticket → 04 Assignee`), `#features`, and `#how-it-works`.
- **On-Screen Text:** `ResolveX — Issue & Ticket Management Platform` / `Multi-Organization · Role-Based · Audit-Ready`
- **Suggested Voiceover:**
  > *"Meet ResolveX—a unified, multi-tenant issue and service management platform built to turn scattered support requests into clear, accountable resolutions. Whether you're managing IT helpdesks, campus operations, or client support teams, ResolveX brings organizations, clients, and platform governance into one structured workspace."*

---

## Scene 2: The Problem Statement
- **Screen / Route:** Remain on `/` `#product` section (or transition to `/login` split screen)
- **Visual Action:** Highlight the `"How a ticket moves through ResolveX"` flow (`Organization → Client → Ticket → Assignee`), then click **"Login"** in the top navbar to open `/login`.
- **On-Screen Text:** `No Lost Tickets. No Unverified Access. Complete Ownership.`
- **Suggested Voiceover:**
  > *"Traditional support workflows break down fast—requests get lost in emails, clients have no visibility into progress, and multi-team permissions become messy. ResolveX solves this with verified organizations, approval-gated onboarding, and a strict ticket lifecycle from creation to closure."*

---

## Scene 3: Command Center & Client Dashboard Overview
- **Screen / Route:** `/login` → `/home` (`HomePage`) → `/client/dashboard` (`ClientDashboardPage`)
- **Visual Action:**
  1. On `/login`, sign in as the pre-seeded **Client** demo account → automatically redirects to `/home`.
  2. Briefly showcase `/home`: `"Welcome, <Name>."`, the `"Getting started"` progress bar, `"My Organizations"` panel, and `"Recent Activity"`.
  3. Click **"My Dashboard"** in the top navbar to open `/client/dashboard`.
  4. Highlight the 4 summary cards (`My Raised Tickets`, `Open / Unresolved`, `In Progress`, `Resolved / Closed`) and the `"My Submitted Tickets"` table.
- **On-Screen Text:** `Client Command Center · Real-Time Status Visibility`
- **Suggested Voiceover:**
  > *"After signing in, every user lands on their personal ResolveX command center. From here, clients can view their approved organizations, track recent updates, and open their Client Dashboard to see every ticket they've raised—filtered by status, organization, or keyword."*

---

## Scene 4: Organization Creation & Platform Verification
- **Screen / Route:** `/organizations` (`OrganizationsPage`) → `/platform-admin/login` → `/platform-admin/dashboard`
- **Visual Action:**
  1. In the Client/Owner session, click **"Organizations"** in the top navbar (`/organizations`), click **"New Organization"**, briefly show the verification modal fields (`Organization Name`, `Official Email Domain`, `Official Website`, `Proof Document Reference`, `Contact Phone`), and submit (or show a pre-seeded `Pending` organization card).
  2. Switch browser window/profile to **Platform Admin** at `/platform-admin/login`, enter superadmin credentials, and click **"Authenticate Superadmin"**.
  3. On `/platform-admin/dashboard`, highlight the 6 metric cards, `Organization Growth` chart, and `Organization Status` donut chart.
  4. Click **"Organization Verification Queue"** tab (`?tab=queue`), click **"Details"** on the pending organization to show verified metadata, then click **"Approve"**.
  5. Show the confirmation toast: `"<Org Name>" approved — invitation code provisioned.`
- **On-Screen Text:** `Platform Governance · Verified Tenants · Auto-Provisioned Invite Codes`
- **Suggested Voiceover:**
  > *"Before any workspace goes live on ResolveX, it goes through Platform Governance. New organizations submit their official domain and verification details. In the restricted Admin Console, platform administrators inspect analytics, review each submission, and approve trusted workspaces—automatically generating a unique organization ID and an encrypted invitation code."*

---

## Scene 5: Approval-Gated Client Onboarding via Join Code
- **Screen / Route:** `/organization/dashboard` (Window 2: Org Owner) → `/organizations` (Window 1: Client) → `/org/:orgId/members` (Window 2)
- **Visual Action:**
  1. In the **Org Owner/Admin** session at `/organization/dashboard`, scroll to `Organization Identity` and click **"Copy"** on the `RX-XXXXXXXX` Invitation Code.
  2. Switch to the **Client** session on `/organizations`, click **"Join with Code"**, paste the code, and click **"Request to Join"**.
  3. Switch back to the **Org Owner** session on `/organization/dashboard` (or `/org/:orgId/members`) under `Pending Join Requests` and click **"Client"** (or **"Approve"**) to approve the request.
- **On-Screen Text:** `Encrypted Join Codes · Admin-Approved Onboarding`
- **Suggested Voiceover:**
  > *"Bringing clients onboard is both effortless and secure. Workspace owners copy their encrypted join code and share it with clients. Once a client submits the code, their request sits in a pending queue until an organization admin reviews their identity and assigns the exact role they need."*

---

## Scene 6: Raising a Ticket & Client Tracking
- **Screen / Route:** `/client/dashboard` → `/client/tickets/:issueId` (`ClientTicketDetailsPage`)
- **Visual Action:**
  1. In the **Client** session on `/client/dashboard`, click **"+ Raise Ticket"**.
  2. Select the approved `Organization`, enter an `Issue Title` (e.g., `"VPN access failing for remote engineering team"`), `Detailed Description`, `Priority: High`, and `Category: IT Support`, then click **"Submit Ticket"**.
  3. Show the `"Ticket submitted successfully!"` banner and the new ticket in the table.
  4. Click **"View Details"** on the new ticket to open `/client/tickets/:issueId`, highlighting the 5-step `"Ticket Progress"` bar (`Raised` → `Assigned` → `In Progress` → `Resolved` → `Closed`) and `"Permitted Activity History"`.
- **On-Screen Text:** `Structured Ticket Intake · 5-Stage Progress Timeline`
- **Suggested Voiceover:**
  > *"With organization access approved, clients can raise a ticket in seconds—selecting the target organization, priority level, and category. Immediately, they get a dedicated tracking view with a live five-stage progress timeline, conversation thread, and activity history."*

---

## Scene 7: Staff Triage, Assignment, Conversation & Resolution
- **Screen / Route:** `/org/:orgId/issues` (`IssueDashboardPage`) → `/org/:orgId/issues/:issueId` (`IssueDetailPage`)
- **Visual Action:**
  1. Switch to the **Org Owner/Manager** session in Staff Workspace, click **"Issues Queue"** in the sidebar (`/org/:orgId/issues`).
  2. Demonstrate live filtering by `Status` or `Priority` (e.g., `High`), then click the newly raised ticket row to open `/org/:orgId/issues/:issueId`.
  3. In the right-hand `Ticket Details` card, open the **Assignee** dropdown and assign a staff/manager team member (triggers `POST .../assign` and increments version `v1 → v2`).
  4. Click **"Start Progress"** to move status from `open` to `in_progress`.
  5. In the `Conversation` tab, type a diagnostic update and click **"Post Comment"**.
  6. Click **"Resolve Issue"** to open the resolution modal, enter a detailed `Resolution Note`, and click **"Confirm Resolution"**.
  7. Click **"Close Ticket"**, then switch briefly to the **Activity Trail** tab to show the complete chronological audit log (`assignment_change`, `status_change` with resolution note).
- **On-Screen Text:** `Controlled Lifecycle · Mandatory Resolution Notes · Immutable Audit Trail`
- **Suggested Voiceover:**
  > *"On the team side, staff and managers triage incoming requests from a unified Issues Queue. Managers assign an owner with one click, transition the ticket to In Progress, and collaborate directly with the client in the conversation thread. Every issue requires a documented resolution note before it can be resolved, and every assignment and status change is permanently recorded in the Activity Trail."*

---

## Scene 8: Real-Time In-App Notifications & Team Roster
- **Screen / Route:** Client Window (`/client/dashboard` / `/notifications`) + Org Window (`/org/:orgId/members`)
- **Visual Action:**
  1. Switch to the **Client** window and click the **Bell icon** in the top bar to show the `NotificationDropdown` with unread alerts (`Issue assigned`, `Issue Resolved`, `New comment`).
  2. Click **"View all notifications"** to open `/notifications`, filter by **"Unread Only"**, and click a notification card to jump straight back to `/client/tickets/:issueId`—now showing `Closed` with all 5 green progress steps and the closed-ticket notice.
  3. Cut briefly to `/org/:orgId/members` showing `Staff & Managers` vs `Clients` separation.
- **On-Screen Text:** `Instant In-App Alerts · Role-Isolated Workspaces`
- **Suggested Voiceover:**
  > *"Clients never have to guess what happened to their ticket. Every assignment, comment, and status update triggers a targeted in-app notification that takes them straight to the updated record—while organization admins manage staff and client roles from a clean team roster."*

---

## Scene 9: Closing / Call to Action
- **Screen / Route:** `/` (`LandingPage` final CTA section) or split view of Client Portal + Staff Workspace
- **Visual Action:** Show the final CTA panel on `/` (`"Give every issue a clear path to resolution."`) with `Get Started` and `Login` buttons.
- **On-Screen Text:** `ResolveX — Turn Issues into Resolutions.` / `Multi-Tenant · Verified · Accountable`
- **Suggested Voiceover:**
  > *"From initial organization verification to the final resolution note, ResolveX gives teams and clients one clear, reliable system of record. Get started with ResolveX today and give every issue a clear path to resolution."*
- **Suggested CTA:** `"Start using ResolveX — Register your workspace or explore the live platform."`
