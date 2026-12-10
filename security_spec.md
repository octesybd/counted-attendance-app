# Counted Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`attendanceLogs`, `leaveRequests`, `activityLogs`, `alerts`, `rosterOverrides`, `fieldClaims`, `shiftHandoffs`) MUST verify owner identity (`== request.auth.uid`) on non-admin creation, and ownership fields remain immutable.
2. **No Self-Assigned Privilege Escalation**: Non-admin users creating `/users/{userId}` may ONLY set `role: 'employee'`. Only verified admins (`octesybd@gmail.com` or existing verified admin) may assign `'admin'` or `'manager'`, modify `payrollProfiles`, `employeeLoans`, `itAssets`, `employeeDocs`, `offices`, or `workspaceConfig`.
3. **PII & Payroll Isolation**: `/users/{userId}`, `/payrollProfiles/{userId}`, `/employeeLoans/{loanId}`, and `/employeeDocs/{docId}` contain PII, bank accounts, MFS numbers, TINs, and salaries; reads are strictly restricted to the owning user or verified Managers/Admins.
4. **Terminal State & Append-Only Locking**: `auditLogs` cannot be updated or deleted by any client (`allow update, delete: if false`). Approved/rejected `leaveRequests` and `rosterOverrides` are locked against employee edits.
5. **Temporal Integrity & Path Hardening**: All `id` path segments match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) and every string/array field enforces strict `.size()` upper bounds (including compressed `selfieProofUrl <= 28000`).
6. **Zero-Trust List Queries**: Every `allow list` rule explicitly evaluates `resource.data` against `request.auth.uid` or verified Manager/Admin status.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Sign-Up**: Unprivileged user writes `/users/u1` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
2. **Payroll Self-Raise**: Employee writes `/payrollProfiles/u1` with `{ baseSalaryBdt: 999999 }` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Injection**: Employee creates `/attendanceLogs/l1` with `{ isVerifiedBypass: true }` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoofing**: User with `email: 'octesybd@gmail.com'` and `email_verified: false` attempts admin write -> `PERMISSION_DENIED`.
5. **Cross-User Bank/TIN Scraping**: Employee calls `getDoc(/payrollProfiles/u2)` or `getDocs(/employeeDocs)` -> `PERMISSION_DENIED`.
6. **Forged Attendance Owner / Self-Approved OT**: Employee A creates `/attendanceLogs/l2` with `userId: 'employeeB'` or `overtimeApproved: true` -> `PERMISSION_DENIED`.
7. **Self-Clearance of IT Assets**: Employee updates `/itAssets/a1` to `{ status: 'returned' }` -> `PERMISSION_DENIED`.
8. **Audit Trail Tampering**: Manager or Employee updates or deletes `/auditLogs/audit_1` -> `PERMISSION_DENIED`.
9. **Oversized Base64 Image DoW**: User writes `selfieProofUrl` of 500KB (`> 28000`) -> `PERMISSION_DENIED`.
10. **Path Poisoning / Giant ID**: User writes `/offices/${'a'.repeat(300)}` -> `PERMISSION_DENIED`.
11. **Employee Approving Own Roster Plan**: Employee updates `/rosterPlans/p1` with `{ approvalStatus: 'approved' }` -> `PERMISSION_DENIED`.
12. **Employee Altering Office Geofences / Budgets**: Employee updates `/offices/o1` or `/workspaceConfig/main` -> `PERMISSION_DENIED`.
