/**
 * Fixed-tree re-probe for the hunting-lease-easement-farmer audit.
 *
 * Same seed-1 dispatcher surface as `probe-hunting-lease-easement.seed1.ts`,
 * re-run after the F1/F2/F3/F5/F6 fixes: enrolment now needs no land buyout,
 * duty refusals are registered codes, a partial easement refuses an oversized
 * planting order, and a same-year re-enrol names the cycle guard.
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

const status0 = await invokeTool(session, 'get_land_enterprise_status', {});
log('orientation: bands and tenure eligibility', {
  code: status0.code,
  bands: (status0.data as Record<string, unknown>)['bands'],
  tenureEligibility: (status0.data as Record<string, unknown>)[
    'tenureEligibility'
  ],
});

const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: 'F-001',
  kind: 'conservation_easement',
  acres: 40,
});
const enrollment = (enrolled.data as Record<string, unknown>)['enrollment'] as
  | Record<string, unknown>
  | undefined;
log('enrol easement on the starting lease (no buyout)', {
  code: enrolled.code,
  amountCents: (enrolled.data as Record<string, unknown>)['amountCents'],
  enrollmentId: enrollment?.['id'],
  duties: enrollment?.['duties'],
  enterpriseUse: session.run.state.fields[0]?.enterpriseUse ?? null,
  govPayments: accountBalanceCents(session.run.state.ledger, 'gov_payments'),
  cash: session.run.state.finance.cashCents,
});

const wrongDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: String(enrollment?.['id']),
  duty_code: 'Not A Duty',
});
log('duty: unknown code is a registered refusal', {
  code: wrongDuty.code,
  data: wrongDuty.data,
});

const aliasDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: String(enrollment?.['id']),
  duty_code: 'stewardship',
});
log('duty: stable dutyId alias honours the duty', {
  code: aliasDuty.code,
});

const againDuty = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollment_id: String(enrollment?.['id']),
  duty_code: 'Easement Stewardship',
});
log('duty: second honour is ALREADY_RESOLVED', { code: againDuty.code });

const plant = await invokeTool(session, 'plant_field', {
  fieldId: 'F-001',
  cropId: 'corn',
  acres: 40,
  seed_units: 34_000,
  frostOverride: true,
});
log('acre removal: plant on fully committed field', {
  code: plant.code,
  data: plant.data,
});

const before = accountBalanceCents(session.run.state.ledger, 'gov_payments');
const terminated = await invokeTool(session, 'terminate_land_enterprise', {
  enrollment_id: String(enrollment?.['id']),
});
log('termination: early exit clawback', {
  code: terminated.code,
  amountCents: (terminated.data as Record<string, unknown>)['amountCents'],
  govPaymentsDelta:
    accountBalanceCents(session.run.state.ledger, 'gov_payments') - before,
  enterpriseUse: session.run.state.fields[0]?.enterpriseUse ?? null,
});

const reEnrol = await invokeTool(session, 'enroll_land_enterprise', {
  field_id: 'F-001',
  kind: 'hunting_lease',
  acres: 10,
});
log('same-year re-enrol after termination', {
  code: reEnrol.code,
  data: reEnrol.data,
});
