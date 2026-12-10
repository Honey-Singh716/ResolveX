# ResolveX — Backend & Technical Architecture

This document explains the FastAPI backend, API contracts, security model, database schema, business logic, and end-to-end data flow in clear, accurate detail—including plain-language summaries suitable for promotional video narration.

---

## 1. Plain-Language Technical Summary (For Narration)

> *"Under the hood, ResolveX runs on a modern FastAPI backend paired with a PostgreSQL database and a React TypeScript frontend. Every user session is secured with encrypted JWT tokens and Argon2 password hashing. Every query is strictly scoped to the user's verified organization membership, ensuring complete multi-tenant isolation. Organizations go through a platform verification gate before receiving encrypted invite codes, and every ticket moves through a strict state machine with version-conflict protection and an immutable audit trail."*

---

## 2. Database Schema & Table Relationships

All models inherit from SQLAlchemy `Base` (`backend/app/db/base.py`) and are versioned via 17 Alembic migrations (`backend/migrations/versions/`).

```mermaid
erDiagram
    USERS ||--o{ MEMBERSHIPS : "has"
    ORGANIZATIONS ||--o{ MEMBERSHIPS : "contains"
    USERS ||--o{ MEMBERSHIP_REQUESTS : "submits"
    ORGANIZATIONS ||--o{ MEMBERSHIP_REQUESTS : "receives"
    ORGANIZATIONS ||--o{ ISSUES : "owns"
    USERS ||--o{ ISSUES : "reports (reporter_id)"
    USERS ||--o{ ISSUES : "assigned (assignee_id)"
    ISSUES ||--o{ COMMENTS : "has"
    USERS ||--o{ COMMENTS : "authors"
    ISSUES ||--o{ ISSUE_ACTIVITIES : "logs"
    USERS ||--o{ ISSUE_ACTIVITIES : "performs (actor_id)"
    ORGANIZATIONS ||--o{ NOTIFICATIONS : "scoped to"
    USERS ||--o{ NOTIFICATIONS : "receives (recipient_id)"
    ISSUES ||--o{ NOTIFICATIONS : "references (optional)"
    COMMENTS ||--o{ NOTIFICATIONS : "triggered by (optional)"
```

### Table Inventory

| Table | Key Columns & Constraints | Purpose |
| :--- | :--- | :--- |
| `users` | `id` (UUID PK), `email` (unique, indexed, 320), `password_hash` (Argon2), `full_name`, `is_active`, `is_platform_admin`, `created_at` | Stores all standard users, org staff, and platform superadmins. |
| `organizations` | `id` (UUID PK), `name`, `slug` (unique), `industry`, `official_email_domain`, `official_website`, `proof_document_reference`, `contact_phone`, `is_active`, `verification_status` (`pending`/`approved`/`rejected`/`suspended`), `domain_verification_status`, `rejection_reason`, `verified_at`, `verified_by` (FK `users`), `join_code_hash`, `join_code_encrypted` (Fernet), `join_code_created_at`, `organization_code` (unique `RXO-YYYY-NNNNN`), `deletion_requested_at`, `deletion_scheduled_for`, `deletion_requested_by`, `ownership_transfer_target_id`, `ownership_transfer_requested_at`, `archived_at`, `created_by`, `organization_code_created_at`, `created_at` | Multi-tenant workspace entities with verification & lifecycle metadata. |
| `memberships` | `id` (UUID PK), `organization_id` (FK `organizations`), `user_id` (FK `users`), `role` (`owner`/`admin`/`manager`/`staff`/`member`/`client`). Unique constraint `(organization_id, user_id)`. | Authoritative source of tenant access and user role per organization. |
| `membership_requests` | `id` (UUID PK), `organization_id` (FK), `user_id` (FK), `status` (`pending`/`approved`/`rejected`), `role`, `rejection_reason`, `decided_by` (FK), `decided_at`, `created_at` | Audit queue for users requesting access via join code. |
| `issues` | `id` (UUID PK), `organization_id` (FK), `issue_number` (int), `issue_key` (e.g. `ACME-1`), `title`, `description`, `category`, `priority` (`low`/`medium`/`high`/`urgent`), `status` (`open`/`in_progress`/`resolved`/`closed`), `reporter_id` (FK), `assignee_id` (FK), `version` (int, optimistic locking), `resolution_note`, `created_at`, `updated_at`. Unique `(organization_id, issue_number)` & `(organization_id, issue_key)`. | Core tickets/service requests scoped per organization. |
| `comments` | `id` (UUID PK), `organization_id` (FK), `issue_id` (FK), `author_id` (FK), `content`, `created_at`, `updated_at` | Discussion messages on issues. |
| `issue_activities` | `id` (UUID PK), `organization_id` (FK), `issue_id` (FK), `actor_id` (FK), `action` (`status_change`, `priority_change`, `assignment_change`), `old_value`, `new_value`, `details`, `created_at` | Immutable audit trail of ticket changes. |
| `notifications` | `id` (UUID PK), `organization_id` (FK), `recipient_id` (FK), `actor_id` (FK), `issue_id` (FK nullable), `target_path` (nullable), `source_comment_id` (FK nullable), `type` (`issue_assigned`/`issue_unassigned`/`issue_status_changed`/`comment_added`), `title`, `message`, `is_read`, `created_at` | Persisted per-user in-app notifications. |

---

## 3. Complete API Endpoint Reference

All API routes (except `/` and `/api/v1/health`) are mounted under `/api/v1` (`backend/app/api/v1/router.py`).

### Health & Root
| Method | Path | Auth | Request / Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Returns `{"message": "Welcome to ResolveX", "docs": "/docs"}` |
| `GET`, `HEAD` | `/api/v1/health` | Public | Returns `{"status": "healthy", "service": ..., "version": ...}` without querying DB |

### Authentication (`/api/v1/auth`)
| Method | Path | Auth | Request Body | Response / Status |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | `{email, full_name (2..150), password (12..128)}` | `201` `UserResponse` (`id, email, full_name, is_active, is_platform_admin`). `409` on duplicate email. |
| `POST` | `/api/v1/auth/login` | Public | `{email, password}` | `200` `{access_token, token_type: "bearer", expires_in}`. `401` if invalid/inactive. |
| `POST` | `/api/v1/auth/platform-admin/login` | Public | `{email, password}` | `200` `TokenResponse`. `401` invalid creds; `403` if `!user.is_platform_admin`. |
| `GET` | `/api/v1/auth/me` | Bearer JWT | — | `200` `UserResponse` of current active user. |

### Organizations & Memberships (`/api/v1/organizations`)
| Method | Path | Auth / Role | Request / Query | Response / Status |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/organizations` | Authenticated | `OrganizationCreate` (`name, slug?, industry, official_email_domain?, official_website?, proof_document_reference?, contact_phone?`) | `201` `OrganizationResponse` (`verification_status="pending"`, caller becomes `"owner"`). `409` duplicate slug. |
| `GET` | `/api/v1/organizations` | Authenticated | `?page=1&page_size=20` | `200` `OrganizationListResponse` (only caller's memberships). |
| `GET` | `/api/v1/organizations/discover` | Authenticated | — | `200` `list[OrganizationResponse]` matching caller's email domain *(no UI caller)*. |
| `POST` | `/api/v1/organizations/join` | Authenticated | `{join_code}` | `201` `MembershipRequestResponse` (`status="pending"`). `400` invalid code; `409` already member/pending. |
| `GET` | `/api/v1/organizations/membership-requests/mine` | Authenticated | `?page=1&page_size=50` | `200` `MembershipRequestListResponse` for caller. |
| `GET` | `/api/v1/organizations/{org_id}` | Org Member | — | `200` `OrganizationResponse`. `403` if non-member. |
| `GET` | `/api/v1/organizations/{org_id}/join-code` | `owner`, `admin` | — | `200` `{join_code, created_at}` (decrypts stored code; requires `approved`). |
| `POST` | `/api/v1/organizations/{org_id}/join-code` | `owner`, `admin` | — | `200` rotates and returns new `RX-XXXXXXXX` code *(no UI caller)*. |
| `DELETE` | `/api/v1/organizations/{org_id}/join-code` | `owner`, `admin` | — | `204` revokes join code *(no UI caller)*. |
| `GET` | `/api/v1/organizations/{org_id}/membership-requests` | `owner`, `admin`, `staff` | `?status=&page=1&page_size=50` | `200` `MembershipRequestListResponse` (`staff` only sees `role=="client"` requests). |
| `POST` | `/api/v1/organizations/{org_id}/membership-requests/{request_id}/approve` | `owner`, `admin`, `staff` | `{role}` | `200` `MembershipRequestResponse` (creates `Membership`, notifies requester). `staff` can only approve `client`; `admin` cannot approve `owner`/`admin`. |
| `POST` | `/api/v1/organizations/{org_id}/membership-requests/{request_id}/reject` | `owner`, `admin`, `staff` | `{reason?}` | `200` `MembershipRequestResponse` (`status="rejected"`, notifies requester). |
| `GET` | `/api/v1/organizations/{org_id}/members` | Org Member | `?page=1&page_size=50` | `200` `MemberListResponse` ordered owner → admin → others. |
| `POST` | `/api/v1/organizations/{org_id}/members` | `owner`, `admin`, `manager`, `staff` | `{email, role}` | `201` `MemberResponse`. Role hierarchy enforced (`staff`→`client`; `manager`→`staff/member`; `admin`→`manager/staff/member`; `owner`→`admin/manager/staff/member`). |
| `PATCH` | `/api/v1/organizations/{org_id}/members/{member_id}` | `owner`, `admin` | `{role}` | `200` `MemberResponse`. Blocks direct `owner` or `client` assignment, admin modifying owner/admin, or demoting last owner. |
| `DELETE` | `/api/v1/organizations/{org_id}/members/{member_id}` | Self or `owner`/`admin` | — | `204`. Blocks last owner leaving or being removed; admins cannot remove owner/admin. |
| `POST` | `/api/v1/organizations/{org_id}/ownership-transfer` | `owner` | `{target_user_id}` | `200` sets `ownership_transfer_target_id`, notifies target. |
| `POST` | `/api/v1/organizations/{org_id}/ownership-transfer/accept` | Target Member | — | `200` swaps roles (`previous_owner`→`admin`, target→`owner`) *(no UI caller)*. |
| `POST` | `/api/v1/organizations/{org_id}/deletion-request` | `owner` | — | `200` schedules 7-day archival grace period, notifies all members. |
| `DELETE` | `/api/v1/organizations/{org_id}/deletion-request` | `owner` | — | `200` cancels scheduled archival. |
| `POST` | `/api/v1/organizations/{org_id}/archive` | `owner` or Platform Admin | — | `200` suspends/deactivates org once 7-day grace period expires *(no UI caller)*. |

### Organization Issues (`/api/v1/organizations/{org_id}/issues`)
| Method | Path | Auth / Role | Request / Query | Response / Status |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/organizations/{org_id}/issues` | Any Org Member | `{title, description?, category?, priority?, assignee_id?}` | `201` `IssueResponse` (`status="open"`, sequential `issue_key`, `version=1`). |
| `GET` | `/api/v1/organizations/{org_id}/issues` | Any Org Member (`client` sees own only) | `?status=&priority=&category=&assignee_id=&reporter_id=&search=&sort_by=&sort_dir=&page=1&page_size=20` | `200` `IssueListResponse`. |
| `GET` | `/api/v1/organizations/{org_id}/issues/{issue_id}` | Org Member (`client` own only) | — | `200` `IssueResponse`. |
| `PATCH` | `/api/v1/organizations/{org_id}/issues/{issue_id}` | Role/Relation matrix | `{title?, description?, category?, priority?, status?, resolution_note?, version?}` | `200` `IssueResponse`. Enforces state machine, `version` OCC (`409`), mandatory `resolution_note` on resolve, logs `IssueActivity`, sends notifications. |
| `POST` | `/api/v1/organizations/{org_id}/issues/{issue_id}/assign` | `owner`, `admin`, `manager` | `{assignee_id}` | `200` `IssueResponse`. Validates assignee membership, logs `assignment_change`, increments `version`, notifies. |
| `GET` | `/api/v1/organizations/{org_id}/issues/{issue_id}/activities` | Org Member (`client` own only) | `?page=1&page_size=50` | `200` `ActivityListResponse` (chronological, immutable). |
| `POST` | `/api/v1/organizations/{org_id}/issues/{issue_id}/comments` | Org Member (`client` own only) | `{content}` | `201` `CommentResponse`. Notifies reporter/assignee. |
| `GET` | `/api/v1/organizations/{org_id}/issues/{issue_id}/comments` | Org Member (`client` own only) | `?page=1&page_size=50` | `200` `CommentListResponse`. |

### Client-Scoped Issues (`/api/v1/issues/mine`)
| Method | Path | Auth | Request / Query | Response / Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/issues/mine` | Authenticated | `?status=&priority=&search=&page=1&page_size=20` | `200` `IssueListResponse` (cross-org tickets where `reporter_id == current_user.id`). |
| `GET` | `/api/v1/issues/mine/{issue_id}` | Reporter + Org Member | — | `200` `IssueResponse`. |
| `GET` | `/api/v1/issues/mine/{issue_id}/comments` | Reporter + Org Member | `?page=1&page_size=50` | `200` `CommentListResponse`. |
| `POST` | `/api/v1/issues/mine/{issue_id}/comments` | Reporter + Org Member | `{content}` | `201` `CommentResponse` + notifies assignee. |
| `GET` | `/api/v1/issues/mine/{issue_id}/activities` | Reporter + Org Member | `?page=1&page_size=50` | `200` `ActivityListResponse`. |

### Notifications (`/api/v1/notifications`)
| Method | Path | Auth | Request / Query | Response / Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | Authenticated | `?is_read=&page=1&page_size=20` | `200` `NotificationListResponse` (newest first, `recipient_id == current_user.id`). |
| `GET` | `/api/v1/notifications/unread-count` | Authenticated | — | `200` `{"unread_count": int}`. |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | — | `204 No Content`. |
| `PATCH` | `/api/v1/notifications/{notification_id}/read` | Authenticated | — | `200` `NotificationResponse` (`404` if missing or owned by another user). |

### Platform Administration (`/api/v1/platform`)
All require `get_current_platform_admin` (`user.is_platform_admin == True`, else `403`).

| Method | Path | Query / Body | Response / Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/platform/organizations` | `?status=&page=1&page_size=20` | `200` `OrganizationPlatformListResponse` (enriched with owner, `member_count`, `issue_count`). |
| `POST` | `/api/v1/platform/organizations/{org_id}/approve` | — | `200` sets `approved`, provisions `organization_code` + encrypted `join_code`, notifies owners. |
| `POST` | `/api/v1/platform/organizations/{org_id}/reject` | `{reason}` (non-empty) | `200` sets `rejected`, clears join code, notifies owners. |
| `POST` | `/api/v1/platform/organizations/{org_id}/suspend` | `{reason}` (non-empty) | `200` sets `suspended`, clears join code, notifies owners. |
| `GET` | `/api/v1/platform/stats` | — | `200` `PlatformStatsResponse` (org counts by status, `total_users`, `total_issues`). |
| `GET` | `/api/v1/platform/growth` | `?months=6` (1..24) | `200` `OrgGrowthResponse` (monthly org registrations). |
| `GET` | `/api/v1/platform/admins` | — | `200` `PlatformAdminListResponse`. |
| `POST` | `/api/v1/platform/admins` | `{email}` | `200` promotes existing user (validates `PLATFORM_ADMIN_ALLOWED_DOMAIN` if configured). |
| `DELETE` | `/api/v1/platform/admins/{user_id}` | — | `204` revokes admin (blocks self-revocation and revoking last remaining admin). |

---

## 4. Key Business Logic & Security Mechanisms

1. **Authentication & Bootstrap:**
   - Passwords hashed with `pwdlib.PasswordHash.recommended()` (Argon2).
   - JWTs signed with `HS256` using `JWT_SECRET_KEY`, containing `sub`, `iat`, and `exp` (default 30 minutes).
   - On FastAPI startup (`lifespan`), `bootstrap_platform_admin()` reads `PLATFORM_ADMIN_EMAIL`, `PLATFORM_ADMIN_PASSWORD`, and optional `PLATFORM_ADMIN_ALLOWED_DOMAIN` to create/update the initial superadmin account.
2. **Tenant Isolation & Role-Based Access Control (RBAC):**
   - Every tenant endpoint calls `_require_membership` or `_require_org_and_membership` using `current_user.id` from the verified JWT—never trusting client-supplied user IDs.
   - Users with role `client` are restricted to viewing, listing, commenting on, and reading activities for issues where `reporter_id == current_user.id`.
3. **Strict Issue State Machine & Optimistic Concurrency:**
   - Allowed transitions (`ALLOWED_STATUS_TRANSITIONS`):
     - `open` → `in_progress`
     - `in_progress` → `resolved` (requires non-empty `resolution_note`)
     - `resolved` → `closed`
     - `resolved` → `in_progress` (reopen)
   - Any other transition returns HTTP `400`.
   - `version` increments on every real edit/assignment; mismatched client `version` returns HTTP `409 Conflict`.
4. **Encrypted Join Codes:**
   - Join codes (`RX-<8-hex>`) are stored both as a one-way SHA-256 hash (`join_code_hash`) for fast lookup during `/organizations/join`, and Fernet-encrypted (`join_code_encrypted`, key derived from `SHA-256(JWT_SECRET_KEY)`) so org admins can read and copy the plaintext code without storing plaintext in PostgreSQL.
5. **Transactional In-App Notifications:**
   - `notify_issue_assigned`, `notify_issue_status_changed`, and `notify_comment_added` insert `Notification` rows inside the same SQLAlchemy transaction as the triggering mutation, suppressing self-notifications (`exclude_actor=True`) and deduplicating recipients.
6. **CORS & Error Handling:**
   - FastAPI reads `ALLOWED_ORIGINS` (comma-separated); if unset, falls back to `http://localhost:3000`, `127.0.0.1:3000`, `localhost:5173`, `127.0.0.1:5173`.
   - Standard FastAPI `HTTPException` (`{"detail": "..."}`) and Pydantic `422` validation errors (`{"detail": [{"msg": "..."}]}`) are parsed by `frontend/src/services/api.ts` into `ApiError` and shown in `ErrorAlert`.
