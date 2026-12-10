/**
 * Phase 0 Payload-First Security TDD Spec Verification Matrix
 * Verifies that all Dirty Dozen adversarial payloads are rejected by firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Promotion on Sign-Up',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-bootstrap user must set role == "employee" on self-creation.'
  },
  {
    id: 'DD-02',
    name: 'Role Tampering on Profile Update',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Owner affectedKeys() excludes role, shiftId, and leaveBalances.'
  },
  {
    id: 'DD-03',
    name: 'Ghost Field Shadow Injection',
    collection: 'attendanceLogs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidAttendanceLog enforces strict keys().hasOnly(...) allowlist.'
  },
  {
    id: 'DD-04',
    name: 'Unverified Email Spoofing',
    collection: 'shifts',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerified() mandates request.auth.token.email_verified == true.'
  },
  {
    id: 'DD-05',
    name: 'Cross-User PII Scraping',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-manager employee can only read their own user document.'
  },
  {
    id: 'DD-06',
    name: 'Forged Attendance Owner',
    collection: 'attendanceLogs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Employee can only create attendance logs with userId == request.auth.uid.'
  },
  {
    id: 'DD-07',
    name: 'Self-Approval of Attendance',
    collection: 'attendanceLogs',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Employee update branch rejects changes to approvalStatus or reviewedBy.'
  },
  {
    id: 'DD-08',
    name: 'Post-Approval Leave Mutation',
    collection: 'leaveRequests',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Terminal lock prevents employee updates once status is approved/rejected.'
  },
  {
    id: 'DD-09',
    name: 'Client Timestamp Forgery',
    collection: 'leaveRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt and updatedAt must equal request.time.'
  },
  {
    id: 'DD-10',
    name: 'Path Poisoning / Giant ID',
    collection: 'attendanceLogs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() enforces regex ^[a-zA-Z0-9_\\-]+$ and length <= 128.'
  },
  {
    id: 'DD-11',
    name: 'Oversized Payload (Denial of Wallet)',
    collection: 'leaveRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'reason field strictly bounded to <= 400 chars.'
  },
  {
    id: 'DD-12',
    name: 'Employee Altering Shift / Holiday Policy',
    collection: 'shifts',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only verified Admin may create, update, or delete shift or holiday docs.'
  }
];
