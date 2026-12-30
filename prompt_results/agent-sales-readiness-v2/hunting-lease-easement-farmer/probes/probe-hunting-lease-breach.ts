/**
 * Engine-level duty-breach and expiry probe for the hunting-lease-easement
 * audit.
 *
 * The dispatcher's multi-day `end_phase` sleep did not finish a 30-day window
 * inside the probe budget, so this probe drives the same Night sweep
 * (`advanceLandEnterpriseNight`) with an explicit clock after a real
 * dispatcher enrolment. No mocking of the sweep itself.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  advanceLandEnterpriseNight,
  honourLandEnterpriseDuty,
  landEnterpriseAlerts,
} from '../../../../src/farmbench/engine/land-enterprises.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);

function log(label: string, payload: Record<string, unknown>): void {
  console.log(JSON.stringify({ label, ...payload }));
}

// Tenure: buy out the starting lease so enrolment is admissible.
await invokeTool(session, 'buy_land', { parcelId: 'home_place_40' });
const field = session.run.state.fields[0]!;
const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: field.id,
  kind: 'hunting_lease',
  acres: field.acres,
});
const enrollData = enrolled.data as Record<string, unknown>;
const enrollment = enrollData['enrollment'] as Record<string, unknown>;
const enrollmentId = String(enrollment['id']);
log('breach: hunting lease enrolled at day 1', {
  code: enrolled.code,
  enrollmentId,
  annualPaymentCents: enrollData['amountCents'],
  duty: enrollment['duties'],
  cash: session.run.state.finance.cashCents,
  otherIncome: accountBalanceCents(session.run.state.ledger, 'other_income'),
});

// Miss the day-90 safety duty: sweep at night on day 91.
const nightClock = {
  ...session.run.state.clock,
  day: 91,
  phase: 'night' as const,
};
const afterBreach = advanceLandEnterpriseNight(session.run.state, nightClock);
(session.run as { state: unknown }).state = afterBreach;
log('breach: Night sweep past day-90 duty', {
  duties: (
    afterBreach.extendedSystems?.landEnterprises?.enrollments[0]?.duties ?? []
  ).map((duty) => ({ code: duty.code, breached: duty.breached })),
  clawbackNotices: afterBreach.notices
    .filter((notice) => notice.code === 'LAND_ENTERPRISE_BREACH')
    .map((notice) => notice.message),
  cashDelta: afterBreach.finance.cashCents - session.run.state.finance.cashCents,
  otherIncome: accountBalanceCents(afterBreach.ledger, 'other_income'),
  accountsPayable: accountBalanceCents(afterBreach.ledger, 'accounts_payable'),
  alerts: landEnterpriseAlerts(afterBreach).map((alert) => ({
    id: alert.id,
    message: alert.message,
    severity: alert.severity,
    enablingTool: alert.enablingTool ?? null,
  })),
});

// Late duty acknowledgement must be refused as overdue.
const late = honourLandEnterpriseDuty(
  afterBreach,
  enrollmentId,
  'Hunting Lease Safety',
  nightClock,
);
log('breach: late honour attempt after the duty day', {
  ok: late.ok,
  code: late.ok ? 'OK' : late.code,
});

// Expiry sweep: the annual term ends with the crop year.
const nextYear = {
  ...session.run.state.clock,
  yearIndex: 1,
  day: 1,
  phase: 'night' as const,
};
const afterExpiry = advanceLandEnterpriseNight(afterBreach, nextYear);
log('expiry: sweep into year 1', {
  enrollmentCount:
    afterExpiry.extendedSystems?.landEnterprises?.enrollments.length ?? 0,
  fieldEnterpriseUse: afterExpiry.fields[0]?.enterpriseUse ?? null,
  fieldEnrolledAcres: afterExpiry.fields[0]?.enrolledAcres ?? null,
});
