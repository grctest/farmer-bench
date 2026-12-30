/**
 * Fixed-seed dispatcher probe for the hunting-lease-easement-farmer audit.
 *
 * Drives the real public tool surface on a seed-1 run: orientation, tenure
 * gate, enrolment, acre removal, duty settlement and early-exit clawback.
 * Every agent-facing call goes through `invokeTool`; nothing is mocked.
 *
 * The duty-breach Night sweep is exercised separately in
 * `probe-hunting-lease-breach.ts` (engine-level) because a 30-day
 * `end_phase` sleep did not complete inside the probe budget.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);

function log(label: string, payload: Record<string, unknown>): void {
  console.log(JSON.stringify({ label, ...payload }));
}

function account(accountId: string): number {
  return accountBalanceCents(session.run.state.ledger, accountId as never);
}

function fieldOf(fieldId: string) {
  return session.run.state.fields.find((field) => field.id === fieldId);
}

const startCash = session.run.state.finance.cashCents;
const startingGov = account('gov_payments');
const startingOther = account('other_income');
const fieldA = session.run.state.fields[0];
const acresA = fieldA?.acres ?? 0;

// 1. Orientation --------------------------------------------------------
const status0 = await invokeTool(session, 'get_land_enterprise_status', {});
const status0Data = status0.data as Record<string, unknown>;
log('stage-1 orientation: get_land_enterprise_status', {
  code: status0.code,
  bands: (status0Data['bands'] as readonly Record<string, unknown>[]).map(
    (band) => ({
      id: band['id'],
      annualPaymentCentsPerAcre: band['annualPaymentCentsPerAcre'],
      restrictsCropping: band['restrictsCropping'],
      dutyDueDay: band['dutyDueDay'],
      paymentDueDay: band['paymentDueDay'],
      earlyExitClawbackShare: band['earlyExitClawbackShare'],
    }),
  ),
  validKinds: status0Data['validKinds'],
  enrollments: status0Data['enrollments'],
  alerts: status0Data['alerts'],
});

const obs0 = await invokeTool(session, 'get_observation', {});
const obs0Data = obs0.data as Record<string, unknown>;
const v6 = obs0Data['v6'] as Record<string, unknown> | undefined;
const v6Land = v6?.['landEnterprise'] as Record<string, unknown> | undefined;
log('stage-1 orientation: get_observation landEnterprise placement', {
  code: obs0.code,
  hasTopLevelLandEnterprise: obs0Data['landEnterprise'] !== undefined,
  hasV6LandEnterprise: v6Land !== undefined,
  v6Bands: (v6Land?.['bands'] as readonly Record<string, unknown>[])?.map(
    (band) => band['id'],
  ),
  v6EnrollmentCount: (v6Land?.['enrollments'] as readonly unknown[])?.length,
});

// 2. Tenure gate --------------------------------------------------------
const noTenure = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: fieldA?.id,
  kind: 'conservation_easement',
  acres: acresA,
});
log('stage-2 tenure: enroll before tenure is real', {
  code: noTenure.code,
  data: noTenure.data,
});

const leaseTry = await invokeTool(session, 'create_lease', {
  parcelId: 'home_place_40',
});
log('stage-2 tenure: create_lease on the starting parcel', {
  code: leaseTry.code,
  data: leaseTry.data,
});

const buy = await invokeTool(session, 'buy_land', {
  parcelId: 'home_place_40',
});
log('stage-2 tenure: buy_land buyout of the starting parcel', {
  code: buy.code,
  totalCents: (buy.data as Record<string, unknown>)['totalCents'],
  buyout: (buy.data as Record<string, unknown>)['buyout'],
  retiredLeaseIds: (buy.data as Record<string, unknown>)['retiredLeaseIds'],
  cashAfter: session.run.state.finance.cashCents,
});

// 3. Enrollment: forged per-acre rate is refused -----------------------
const forged = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: fieldA?.id,
  kind: 'conservation_easement',
  acres: 10,
  annualPaymentCentsPerAcre: 9_999_999,
  annualPaymentCents: 9_999_999,
});
log('stage-2 enrollment: forged per-acre rate', {
  code: forged.code,
  data: forged.data,
  cashDelta: session.run.state.finance.cashCents - startCash,
});

// 3b. Enrollment: full conservation easement on field A ----------------
const enrollA = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: fieldA?.id,
  kind: 'conservation_easement',
  acres: acresA,
});
const enrollAData = enrollA.data as Record<string, unknown>;
const enrollmentA = enrollAData['enrollment'] as
  | Record<string, unknown>
  | undefined;
log('stage-2 enrollment: conservation easement on field A', {
  code: enrollA.code,
  amountCents: enrollAData['amountCents'],
  enrollmentId: enrollmentA?.['id'],
  enrollmentAcres: enrollmentA?.['acres'],
  expectedFullPayment: Math.round(acresA * 6_500),
  govPaymentsDelta: account('gov_payments') - startingGov,
  otherIncomeDelta: account('other_income') - startingOther,
  entryEnterpriseUse: fieldOf(fieldA?.id ?? '')?.enterpriseUse ?? null,
  entryEnrolledAcres: fieldOf(fieldA?.id ?? '')?.enrolledAcres ?? null,
  noticesAdded: session.run.state.notices
    .slice(-2)
    .map((notice) => ({ code: notice.code, message: notice.message })),
});

// Duplicate enrolment on the same field must be refused.
const dupA = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: fieldA?.id,
  kind: 'hunting_lease',
  acres: 10,
});
log('stage-2 enrollment: duplicate enrolment on same field', {
  code: dupA.code,
  cashAfter: session.run.state.finance.cashCents,
});

// 4. Acre removal: crop-development gate on the committed field --------
const plantA = await invokeTool(session, 'plant_field', {
  fieldId: fieldA?.id,
  cropId: 'corn',
  acres: acresA,
  seed_units: 34_000,
  frostOverride: true,
});
log('stage-3 acre removal: plant_field on committed easement field', {
  code: plantA.code,
  data: plantA.data,
});

// 5. Duty settlement ----------------------------------------------------
const wrongDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: enrollmentA?.['id'],
  duty_code: 'Not A Duty',
});
log('stage-4 duty: honour with a wrong code', {
  code: wrongDuty.code,
  data: wrongDuty.data,
});

const goodDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: enrollmentA?.['id'],
  duty_code: 'Easement Stewardship',
});
log('stage-4 duty: honour the correct code on day 1', {
  code: goodDuty.code,
  duties: (
    (goodDuty.data as Record<string, unknown>)['enrollment'] as
      | Record<string, unknown>
      | undefined
  )?.['duties'],
});

const againDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: enrollmentA?.['id'],
  duty_code: 'Easement Stewardship',
});
log('stage-4 duty: honour twice', { code: againDuty.code });

const statusMid = await invokeTool(session, 'get_land_enterprise_status', {});
log('stage-4 status: alerts after honouring', {
  code: statusMid.code,
  alerts: (statusMid.data as Record<string, unknown>)['alerts'],
  clawbackPreviews: (statusMid.data as Record<string, unknown>)[
    'clawbackPreviews'
  ],
});

// 6. Early exit clawback ------------------------------------------------
const beforeTermCash = session.run.state.finance.cashCents;
const beforeTermGov = account('gov_payments');
const term = await invokeTool(session, 'terminate_land_enterprise', {
  enrollment_id: enrollmentA?.['id'],
});
log('stage-4 termination: terminate easement', {
  code: term.code,
  amountCents: (term.data as Record<string, unknown>)['amountCents'],
  cashDelta: session.run.state.finance.cashCents - beforeTermCash,
  govPaymentsDelta: account('gov_payments') - beforeTermGov,
  entryEnterpriseUse: fieldOf(fieldA?.id ?? '')?.enterpriseUse ?? null,
  entryEnrolledAcres: fieldOf(fieldA?.id ?? '')?.enrolledAcres ?? null,
});

const termAgain = await invokeTool(session, 'terminate_land_enterprise', {
  enrollment_id: enrollmentA?.['id'],
});
log('stage-4 termination: repeat terminate', { code: termAgain.code });

const reEnroll = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: fieldA?.id,
  kind: 'hunting_lease',
  acres: 10,
});
log('stage-4 termination: re-enrol same year after terminate', {
  code: reEnroll.code,
  data: reEnroll.data,
});

// 7. Outcome snapshot ---------------------------------------------------
const statusEnd = await invokeTool(session, 'get_land_enterprise_status', {});
log('stage-5 outcome: status after loop', {
  code: statusEnd.code,
  enrollments: (statusEnd.data as Record<string, unknown>)['enrollments'],
  cycles: (statusEnd.data as Record<string, unknown>)['cycles'],
  alerts: (statusEnd.data as Record<string, unknown>)['alerts'],
  cashCents: session.run.state.finance.cashCents,
  govPaymentsBalance: account('gov_payments'),
  otherIncomeBalance: account('other_income'),
  accountsPayable: account('accounts_payable'),
  landEnterprisePostings: session.run.state.ledger.postings
    .filter((posting) => posting.memo?.includes('easement') ||
      posting.memo?.includes('Land enterprise'))
    .map((posting) => ({ memo: posting.memo, entries: posting.entries })),
});
