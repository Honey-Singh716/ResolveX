# ResolveX — Navigation and Page Connection Map

All diagrams below reflect the exact routing rules in `frontend/src/App.tsx`, route guards in `frontend/src/components/RoleGuard.tsx`, and navigation calls across layouts and pages.

---

## 1. Authentication & Entry Flow

```mermaid
flowchart TD
    Entry["Browser visits /"] --> CheckAuth{"isLoading?"}
    CheckAuth -->|Yes| Spinner["LoadingSpinner<br/>Authenticating ResolveX session..."]
    CheckAuth -->|No| HasUser{"user exists?"}

    HasUser -->|No| Landing["/ — LandingPage"]
    HasUser -->|Yes, is_platform_admin=true| AdminDash["/platform-admin/dashboard"]
    HasUser -->|Yes, standard user| Home["/home — HomePage"]

    Landing -->|"Click 'Login'"| Login["/login — LoginPage"]
    Landing -->|"Click 'Get Started'"| Register["/register — RegisterPage"]

    Login -->|"Click 'Create one'"| Register
    Register -->|"Click 'Sign in'"| Login
    Login -->|"Click 'Platform administrator sign in'"| AdminLogin["/platform-admin/login"]
    AdminLogin -->|"Click 'Return to Client Login'"| Login

    Register -->|"POST /auth/register + /auth/login OK"| Home
    Login -->|"POST /auth/login OK (standard user)"| Home
    Login -->|"POST /auth/login OK (is_platform_admin)"| AdminDash
    AdminLogin -->|"POST /auth/platform-admin/login OK"| AdminDash

    ProtectedClient["Any ClientGuard Route"] -->|"!user"| Login
    ProtectedOrg["Any OrgGuard Route"] -->|"!user"| Login
    ProtectedAdmin["PlatformAdminGuard Route"] -->|"!user"| AdminLogin
    ProtectedAdmin -->|"!user.is_platform_admin"| Home
```

---

## 2. Client Portal & Onboarding Navigation

```mermaid
flowchart TD
    subgraph ClientLayout["ClientLayout Navbar (Home | My Dashboard | Organizations | Notifications | Bell | User Menu)"]
        Home["/home<br/>HomePage"]
        ClientDash["/client/dashboard<br/>ClientDashboardPage"]
        TicketDetail["/client/tickets/:issueId<br/>ClientTicketDetailsPage"]
        Orgs["/organizations<br/>OrganizationsPage"]
        Notifs["/notifications<br/>NotificationsPage"]
        Profile["/profile<br/>ProfilePage"]
    end

    Home -->|"Join an Organization / Create an Organization<br/>(passes state.open)"| Orgs
    Home -->|"My Organizations → View all"| Orgs
    Home -->|"My Issue Summary → View all / Open Client Portal"| ClientDash
    Home -->|"Recent Activity → View all"| Notifs
    Home -->|"Recent Activity row click"| Notifs
    Home -->|"Approved Staff/Mgmt Org arrow icon"| OrgIssues["/org/:orgId/issues"]

    ClientDash -->|"approvedOrgs == 0 Gate:<br/>Join / Request Org"| Orgs
    ClientDash -->|"Click '+ Raise Ticket'"| RaiseModal(("Raise a New Ticket Modal"))
    RaiseModal -->|"POST /organizations/:id/issues"| ClientDash
    ClientDash -->|"Click 'View Details' on ticket row"| TicketDetail
    TicketDetail -->|"Click 'Back to My Tickets'"| ClientDash

    Orgs -->|"Click 'Join with Code'"| JoinModal(("Join Org Modal"))
    Orgs -->|"Click 'New Organization'"| CreateModal(("Create Org Modal"))
    JoinModal -->|"POST /organizations/join"| Orgs
    CreateModal -->|"POST /organizations (pending)<br/>→ tries /org/:id/issues → OrgGuard"| ClientDash
    Orgs -->|"Approved Org 'Enter Workspace'"| OrgIssues

    Profile -->|"Click 'Manage organizations'"| Orgs
    Notifs -->|"Click notification card (target_path / issue_id)"| TicketDetail
    Notifs -->|"Click notification card (org issue)"| OrgIssueDetail["/org/:orgId/issues/:issueId"]
```

---

## 3. Organization Staff Workspace Navigation

```mermaid
flowchart TD
    OrgEntry["/organization or /org/:orgId"] --> OrgGuard{"OrgGuard Check:<br/>approved org & role in<br/>owner/admin/manager/staff?"}
    OrgGuard -->|No| ClientDashRedirect["Redirect → /client/dashboard"]
    OrgGuard -->|Yes| OrgLayout

    subgraph OrgLayout["OrgLayout (Sidebar + Org Switcher + Top Bar)"]
        OrgDash["/organization/dashboard<br/>OrgDashboardPage"]
        IssuesQ["/org/:orgId/issues<br/>IssueDashboardPage"]
        IssueDet["/org/:orgId/issues/:issueId<br/>IssueDetailPage"]
        Members["/org/:orgId/members<br/>MembersPage"]
        CreateIss["/org/:orgId/issues/new<br/>CreateIssuePage<br/>(Direct URL only)"]
    end

    OrgDash -->|"Sidebar / Hero 'Issues Queue' / 'View All Issues'"| IssuesQ
    OrgDash -->|"Sidebar / Hero 'Team Roster' / 'Team & Join Requests'"| Members
    OrgDash -->|"Click 'Triage' on Recent Issues"| IssueDet
    OrgDash -->|"Owner: 'Transfer Ownership' (window.prompt)"| OrgDash
    OrgDash -->|"Owner: 'Schedule / Cancel Archival' (window.confirm)"| OrgDash

    IssuesQ -->|"Click row or Actions → View Details / Assign"| IssueDet
    IssueDet -->|"Click 'Back to Issues'"| IssuesQ
    IssueDet -->|"Click 'Resolve Issue'"| ResolveModal(("Resolve Issue Modal<br/>Mandatory Resolution Note"))
    ResolveModal -->|"Confirm Resolution"| IssueDet

    Members -->|"Click 'Back to Issues'"| IssuesQ
    Members -->|"Click 'Add Member'"| AddMemberModal(("Add Member Modal"))
    AddMemberModal -->|"POST /organizations/:id/members"| Members
    Members -->|"Self leaves org"| OrgsPage["/organizations"]

    CreateIss -->|"Submit Issue (POST)"| IssueDet
    CreateIss -->|"Back to Issues / Cancel"| IssuesQ

    OrgLayout -->|"Top bar 'Client Portal' button"| ClientDash["/client/dashboard"]
    OrgLayout -->|"User menu 'Sign Out'"| Login["/login"]
```

---

## 4. Platform Administration Portal Navigation

```mermaid
flowchart TD
    AdminEntry["/platform or /platform-admin"] --> AdminGuard{"PlatformAdminGuard:<br/>is_platform_admin?"}
    AdminGuard -->|No user| AdminLogin["/platform-admin/login"]
    AdminGuard -->|Standard user| Home["/home"]
    AdminGuard -->|Admin| AdminDash["/platform-admin/dashboard"]

    subgraph AdminPortal["PlatformAdminLayout + PlatformAdminPage"]
        Overview["Tab: overview<br/>System Overview & Metrics"]
        Queue["Tab: queue (?tab=queue)<br/>Organization Verification Queue"]
        Admins["Tab: admins (?tab=admins)<br/>Platform Administrators"]
        BrokenTabs["Sidebar ?tab=orgs/users/issues/<br/>activity/settings/reports<br/>(Falls back to overview)"]
    end

    Overview -->|"Click Metric Cards / 'View All' / 'Review Queue'"| Queue
    Overview -->|"Click 'View Platform Reports' / 'Promote Admin'"| Admins
    Overview -->|"Click 'Promote Admin'"| PromoteModal(("Promote Admin Modal"))
    Queue -->|"Click 'Promote Admin'"| PromoteModal
    Admins -->|"Click 'Promote Admin'"| PromoteModal

    Queue -->|"Click 'Details'"| OrgReviewModal(("Org Review Detail Modal"))
    Queue -->|"Click 'Reject' / 'Suspend'"| ReasonModal(("Reject / Suspend Reason Modal"))
    Overview -->|"Inline 'Reject'"| ReasonModal
    OrgReviewModal -->|"Click 'Reject'"| ReasonModal

    AdminPortal -->|"Sidebar/Menu 'Staff Workspace'<br/>(if approved staff org exists)"| OrgDash["/organization/dashboard"]
    AdminPortal -->|"User menu 'Sign Out'"| AdminLogin
```
