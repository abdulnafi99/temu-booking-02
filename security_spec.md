# TemuFlow SaaS — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Tenant Isolation**: Every subcollection document (`services`, `bookings`, `blockedSlots`, `whatsappRules`, `whatsappLogs`) MUST belong to a valid parent `/businesses/{bizId}` document whose `ownerId == request.auth.uid` (unless the caller is a verified SaaS admin).
2. **PII Isolation**: `/users/{userId}` and `/businesses/{bizId}` contain email and phone numbers; `get` and `list` are strictly restricted to `ownerId == request.auth.uid` or `isAdmin()`.
3. **No Self-Assigned Privileges**: Clients CANNOT create/update `/admins/{adminId}`, CANNOT self-assign `status: 'locked'/'active'` to unlock a locked business, CANNOT extend their own `activeUntilISO` / `waAddonUntilISO`, and CANNOT create a `subPayments` document with `status: 'approved'`.
4. **Global Reference Integrity**: A `/subPayments/{paymentId}` document cannot be created unless `bizId` points to an existing `/businesses/{bizId}` document owned by `request.auth.uid`.
5. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on creation and remain immutable on update; all `updatedAt` fields must equal `request.time` on create/update.
6. **Terminal State Locking**: Bookings with `status == 'cancelled'` and subscription payments with `status in ['approved', 'rejected']` cannot be modified by non-admin owners.
7. **Strict Key & Size Enforcement**: Every `create` verifies `hasAll` and `hasOnly` (blocking ghost fields), every `update` uses `affectedKeys().hasOnly(...)` inside named action branches wrapped by `isValid[Entity](incoming())`, and every string has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Malicious Payloads

1. **Identity Spoofing on User Profile Create**: `{ "ownerId": "victim_uid", "name": "Attacker", ... }` -> Must return `PERMISSION_DENIED`.
2. **Self-Assigned Admin Marker**: Write to `/admins/{myUid}` with `{ "email": "me@test.com", "createdAt": serverTimestamp }` -> Must return `PERMISSION_DENIED`.
3. **Self-Extension of Pro Plan**: Update `/businesses/{myBiz}` changing `activeUntilISO: "2099-12-31"` as non-admin owner -> Must return `PERMISSION_DENIED`.
4. **Self-Unlock of Locked Business**: Update `/businesses/{myBiz}` changing `status: "active"` when existing `status == "locked"` as non-admin -> Must return `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection on Booking Create**: Valid booking payload plus `"isVerified": true` -> Must return `PERMISSION_DENIED`.
6. **Orphaned Subscription Payment**: Create `/subPayments/p1` referencing `bizId: "other_users_biz"` -> Must return `PERMISSION_DENIED`.
7. **Pre-Approved Subscription Payment**: Create `/subPayments/p2` with `status: "approved"` -> Must return `PERMISSION_DENIED`.
8. **Invalid ID Poisoning**: Create `/businesses/bad$id!with*spaces/services/s1` -> Must return `PERMISSION_DENIED`.
9. **Value Poisoning on Whitelisted Update Key**: Update booking `notes` with a 2,000-char string -> Must return `PERMISSION_DENIED`.
10. **Terminal State Bypass**: Non-admin updating a `cancelled` booking back to `status: "confirmed"` -> Must return `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Create booking with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> Must return `PERMISSION_DENIED`.
12. **Email Spoofing on Admin Access**: Request with `email: "nafiqking@gmail.com"` and `email_verified: false` listing `/businesses` -> Must return `PERMISSION_DENIED`.
