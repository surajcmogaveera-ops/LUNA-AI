# Firestore Security Specification — Lunar Risk Desk

## 1. Data Invariants
1. **PII Isolation**: User email addresses are stored exclusively under `/users/{userId}/private/{docId}` and readable/writable only by the verified owner (`request.auth.uid == userId`) or verified bootstrap admin.
2. **Ownership Integrity**: Every `/workspaces/{workspaceId}`, `/reports/{reportId}`, and `/conversations/{conversationId}` document requires `ownerId == request.auth.uid` on create and preserves `ownerId` immutably on update.
3. **Anti-Privilege Escalation**: Users creating their own `/users/{userId}/private/profile` may only self-assign `role: "reviewer"`, never `"admin"` or `"operator"`.
4. **Temporal & Volumetric Integrity**: All `createdAt` / `updatedAt` timestamps must match `request.time` (Firestore server timestamp) and every string field enforces strict `size()` limits.
5. **Query Security**: Every `allow list` rule explicitly evaluates `resource.data.ownerId == request.auth.uid` (no blanket `isSignedIn()` reads).

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. Unauthenticated read/write to `/workspaces/ws1` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) attempting create -> `PERMISSION_DENIED`
3. Spoofed `ownerId` belonging to another user on create -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true` or `extraKey: 1`) on create -> `PERMISSION_DENIED`
5. Self-assigned `role: "admin"` in `/users/{uid}/private/profile` -> `PERMISSION_DENIED`
6. Mutating immutable `ownerId` or `createdAt` during update -> `PERMISSION_DENIED`
7. Oversized `id` (>128 chars or invalid regex characters) -> `PERMISSION_DENIED`
8. Oversized `summary` (>4000 chars) in `/reports/{reportId}` -> `PERMISSION_DENIED`
9. Client-forged `createdAt` not matching `request.time` -> `PERMISSION_DENIED`
10. Cross-user `get` or `list` query on `/reports` -> `PERMISSION_DENIED`
11. Cross-user PII read on `/users/{otherUid}/private/profile` -> `PERMISSION_DENIED`
12. Invalid `reportType` enum value -> `PERMISSION_DENIED`
