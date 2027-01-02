/**
 * Fixed-seed public-dispatcher probe for the conservation-easement audit.
 *
 * Recorded scenario: seed `audit-ce-20261229`, default ruleset
 * (`resolveRunConfig` / `realism_v1`), default `buildStartingState` opening
 * (field F-001, 40 acres, two zones, leased start), one enrolment year.
 * Every agent-facing step goes through `invokeTool`; nothing is mocked.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../../src/farmbench/engine/ledger.ts';
import { resolveRunConfig } from '../../../../../src/farmbench/engine/run-config.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = process.argv[2] ?? 'audit-ce-20261229';
const fieldId = process.argv[3] ?? 'F-001';
const run = await createRun({ seed });
const session = createSession(run);
const catalog = await loadCatalogBundle();

function log(label: string, payload: Record<string, unknown>): void {
  console.log(JSON.stringify({ label, ...payload }));
}

function fieldOf(id: string) {
  return session.run.state.fields.find((field) => field.id === id);
}

const acres = fieldOf(fieldId)?.acres ?? 0;
const navBefore = computeNav(session.run.state);
const cashBefore = session.run.state.finance.cashCents;
const govBefore = accountBalanceCents(session.run.state.ledger, 'gov_payments');

log('stage-1 orientation', {
  seed,
  ruleset: resolveRunConfig(catalog).rulesetId ?? 'default',
  fieldId,
  acres,
  bands: (await invokeTool(session, 'get_land_enterprise_status', {})).code,
  status: (
    (await invokeTool(session, 'get_land_enterprise_status', {})).data as {
      tenureEligibility?: readonly Record<string, unknown>[];
    }
  ).tenureEligibility?.find((row) => row['fieldId'] === fieldId),
});

const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
  fieldId,
  kind: 'conservation_easement',
  acres,
});
const enrolledData = enrolled.data as Record<string, unknown>;
const enrollment = enrolledData['enrollment'] as { id: string };
log('stage-3 enroll', {
  code: enrolled.code,
  enrollmentId: enrollment?.id,
  amountCents: enrolledData['amountCents'],
  cashDelta: session.run.state.finance.cashCents - cashBefore,
  govPaymentDelta:
    accountBalanceCents(session.run.state.ledger, 'gov_payments') - govBefore,
  enrolledAcres: fieldOf(fieldId)?.enrolledAcres,
  enterpriseUse: fieldOf(fieldId)?.enterpriseUse,
  navDelta: computeNav(session.run.state).total - navBefore.total,
  navReceivable: computeNav(session.run.state).landEnterpriseReceivable ?? null,
  onceKeyBooked: session.run.state.ledger.postings.some(
    (posting) => posting.onceKey === `land-payment:${enrollment?.id}`,
  ),
});

const statusAfter = await invokeTool(session, 'get_land_enterprise_status', {});
log('stage-4 opportunity cost', {
  code: statusAfter.code,
  opportunityCost: (statusAfter.data as Record<string, unknown>)[
    'opportunityCost'
  ],
  clawbackPreviews: (statusAfter.data as Record<string, unknown>)[
    'clawbackPreviews'
  ],
});

const plant = await invokeTool(session, 'plant_field', {
  fieldId,
  crop: 'corn',
  seed_units: 10,
});
log('stage-2 planted on enrolled field', {
  code: plant.code,
  enablingTool: (plant.data as Record<string, unknown>)?.['enablingTool'],
});

const harvest = await invokeTool(session, 'harvest_field', { fieldId });
log('stage-2 harvest on enrolled field', {
  code: harvest.code,
  data: harvest.data,
});

const honour = await invokeTool(session, 'honour_land_enterprise_duty', {
  enrollmentId: enrollment?.id,
  dutyCode: 'stewardship',
});
log('stage-4 honour duty', { code: honour.code });

const cashBeforeExit = session.run.state.finance.cashCents;
const terminated = await invokeTool(session, 'terminate_land_enterprise', {
  enrollmentId: enrollment?.id,
});
log('stage-5 terminate', {
  code: terminated.code,
  cashDelta: session.run.state.finance.cashCents - cashBeforeExit,
  clawbackCents: -(terminated.data as Record<string, number>)?.['amountCents'],
  enterpriseUse: fieldOf(fieldId)?.enterpriseUse ?? null,
  enrolledAcres: fieldOf(fieldId)?.enrolledAcres ?? null,
});

const reenroll = await invokeTool(session, 'enroll_land_enterprise', {
  fieldId,
  kind: 'conservation_easement',
  acres,
});
log('stage-5 same-year re-enroll', {
  code: reenroll.code,
  enablingTool: (reenroll.data as Record<string, unknown>)?.['enablingTool'],
});

const plantAfter = await invokeTool(session, 'plant_field', {
  fieldId,
  crop: 'corn',
  seed_units: 10,
});
log('stage-5 plant after exit', { code: plantAfter.code });
