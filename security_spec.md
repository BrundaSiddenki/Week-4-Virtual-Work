# Security Specification for Quotes History

This specification defines the access control constraints, data invariants, and attack payloads to test the resilience of our Firestore security configuration.

## 1. Data Invariants

1. **Identity Integrity**: All documents in `/quotes_history/{historyId}` must belong to the authenticated user who created them (`request.auth.uid == resource.data.userId` and `request.auth.uid == request.resource.data.userId`).
2. **Restricted Querying (List Enforcer)**: Any list query to `/quotes_history` must filter precisely on the active user's UID (`userId == request.auth.uid`). General blanket reads are strictly denied.
3. **Immutable Fields**: Once a history item is saved, its core contents (`userId`, `quote`, `author`, `category`, and `savedAt`) become strictly immutable. Only user personalization fields (`isFavorite`, `notes`) can be modified during updates.
4. **Rigorous Size Filtering (Denial of Wallet Protection)**:
   - `quote` must be a non-empty string and cannot exceed 1,000 characters.
   - `author` must be a non-empty string and cannot exceed 120 characters.
   - `category` must be a non-empty string and cannot exceed 60 characters.
   - `notes` (if provided) cannot exceed 500 characters.
   - `tags` cannot exceed 10 items.
5. **Types Validation**: Enforce that values have exact type representations (e.g., `quote` is string, `savedAt` is int, `isFavorite` is bool).

---

## 2. The "Dirty Dozen" Malicious Payloads

We design twelve distinct attacks aiming to breach identity, integrity, size boundaries, and state consistency.

1. **Attack 1 (Identity Spoofing - Create)**: Authenticated user `alice_uid` attempts to write a history item owned by `bob_uid`.
2. **Attack 2 (Identity Spoofing - Update)**: Authenticated user `alice_uid` attempts to change the ownership field `userId` of their own quote to `bob_uid`.
3. **Attack 3 (Private Data Leak - Read)**: `alice_uid` attempts to read a quotes history document owned by `bob_uid`.
4. **Attack 4 (Blanket Listing)**: A user attempts to fetch all quotes in the database without adding a search/where filter query checking `userId == auth.uid`.
5. **Attack 5 (Content Modification - Update)**: `alice_uid` attempts to edit the text of a quote they previously saved (immutable breach).
6. **Attack 6 (Author Modification - Update)**: `alice_uid` attempts to transfer the credit of a quote to a different person (immutable breach).
7. **Attack 7 (Ghost Field Injection / Shadow Update - Create)**: `alice_uid` attempts to save a quote containing a hidden field `isAdmin: true` or `role: "admin"` to hijack role-based authorizations.
8. **Attack 8 (Massive Content Resource Exhaustion - Create)**: A user attempts to save a quote containing a 1MB string to consume high database storage.
9. **Attack 9 (Type Poisoning - Create)**: User attempts to save a quote where `savedAt` is a string `"jun-2026"` instead of an integer timestamp.
10. **Attack 10 (Type Poisoning / Boolean Hijack - Create)**: User attempts to save a quote where `isFavorite` is a string `"yes"` or an integer `1` instead of a standard `boolean`.
11. **Attack 11 (Unbounded List / Tags Poisoning - Create)**: User attempts to save a quote containing 50 tag strings to cause performance or indexing degradation.
12. **Attack 12 (Empty Payload Injection - Create)**: User attempts to save a quote where required strings are empty (`""`) or missing entirely.

---

## 3. Test Cases (Representational)

We will implement standard `firestore.rules` that block all 12 scenarios. Below is the conceptual assertion map.

| Attack ID | Target Operation | Test Payload / Query | Expected Result |
| :--- | :--- | :--- | :--- |
| Attack 1 | Create | `{ userId: "bob_uid", quote: "Hi", author: "Bob", ... }` by `alice` | `PERMISSION_DENIED` |
| Attack 2 | Update | `{ userId: "bob_uid", ... }` on doc with `userId: "alice_uid"` by `alice` | `PERMISSION_DENIED` |
| Attack 3 | Read | `get(/quotes_history/bob_doc_id)` by `alice` | `PERMISSION_DENIED` |
| Attack 4 | List | `collection(/quotes_history)` without where condition by `alice` | `PERMISSION_DENIED` |
| Attack 5 | Update | `{ quote: "New Quote Text", ... }` | `PERMISSION_DENIED` |
| Attack 6 | Update | `{ author: "New Author", ... }` | `PERMISSION_DENIED` |
| Attack 7 | Create | `{ userId: "alice_uid", quote: "Hi", isAdmin: true, ... }` | `PERMISSION_DENIED` |
| Attack 8 | Create | `{ userId: "alice_uid", quote: "A" * 1500, ... }` | `PERMISSION_DENIED` |
| Attack 9 | Create | `{ userId: "alice_uid", savedAt: "invalid-timestamp", ... }` | `PERMISSION_DENIED` |
| Attack 10 | Create | `{ userId: "alice_uid", isFavorite: "yes", ... }` | `PERMISSION_DENIED` |
| Attack 11 | Create | `{ userId: "alice_uid", tags: [1, 2, ... (50 times)] }` | `PERMISSION_DENIED` |
| Attack 12 | Create | `{ userId: "alice", quote: "", author: "" }` | `PERMISSION_DENIED` |
