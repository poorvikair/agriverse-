# AgriVerse Firestore Security Specification

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`users`, `fields`, `equipment`, `bookings`, `reviews`, `notifications`, `disputes`) must bind its owner/creator UID to `request.auth.uid` on creation and preserve it as immutable thereafter.
2. **No Self-Assigned Admin or Verification**: Users can register only as `farmer`, `owner`, or `operator` with `verified == false`. Only `isAdmin()` can grant `verified == true` or admin privileges.
3. **PII Isolation**: Email and phone numbers live strictly in `/users/{userId}` where `get` is restricted to owner or admin and `list` is restricted to admin. Public owner/operator metadata lives in `/public_profiles/{userId}`.
4. **Master Gate on Subcollections**: `/bookings/{bookingId}/tracks/{trackId}` requires reading the parent `/bookings/{bookingId}` document to confirm the user is the booking's `farmerId`, `ownerId`, `operatorId`, or an `admin`.
5. **Terminal State Locking**: Bookings reaching `approved` or `cancelled`, invoices reaching `settled` or `refunded`, and disputes reaching `resolved` or `refunded` cannot be mutated by non-admin clients.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Admin Self-Escalation**: Unprivileged user creates `/users/{uid}` with `role: "admin"` -> DENIED.
2. **Self-Verification Spoof**: User updates `/users/{uid}` setting `verified: true` -> DENIED.
3. **PII Cross-Read**: Farmer A reads `/users/{farmerB_uid}` -> DENIED.
4. **PII List Scrape**: Non-admin runs `list` on `/users` -> DENIED.
5. **Shadow Ghost Field**: Farmer creates `/fields/{id}` with extra field `isApproved: true` -> DENIED.
6. **ID Poisoning**: User writes `/fields/{200-char-invalid-id}` -> DENIED.
7. **Orphaned Booking**: Farmer creates booking pointing to non-existent `fieldId` or `equipmentId` -> DENIED.
8. **Cross-Owner Equipment Edit**: Owner B updates Owner A's `/equipment/{id}` -> DENIED.
9. **Post-Approval Tampering**: Operator modifies `completedAcres` on a booking whose `status == "approved"` -> DENIED.
10. **Track Injection**: Unrelated user writes GPS point to `/bookings/{id}/tracks/{tid}` -> DENIED.
11. **Invoice Amount Forgery**: Non-admin modifies `finalAmount` on a `settled` invoice -> DENIED.
12. **Timestamp Spoofing**: Client creates document with backdated `createdAt` instead of `request.time` -> DENIED.
