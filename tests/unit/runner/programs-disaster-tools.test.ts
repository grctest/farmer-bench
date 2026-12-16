/** Disaster programme applications: eligibility gates with honest pending payments. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#programs-disaster-tools]]
/** Morning session bound to a deterministic run. */
async function morningState(seed: string) {
  const run = await createRun({ seed });
  return createSession(run);
}

/** Elects ARC/PLC with an acreage report so disaster prerequisites can pass. */
async function withAcreageReport(
  session: Awaited<ReturnType<typeof morningState>>,
) {
  const elect = await invokeTool(session, 'apply_grant', {
    programId: 'arc_plc',
    answers: { election: 'PLC', crop: 'corn', filedAcres: 40 },
  });
  expect(elect.code).toBe('OK');
}

/** Enrolls one crop-insurance policy for the disaster insurance gate. */
async function withInsurance(
  session: Awaited<ReturnType<typeof morningState>>,
) {
  const enrolled = await invokeTool(session, 'enroll_insurance', {
    policyId: 'POL-DISASTER',
    coverageLevel: 0.8,
    insuredAcres: 40,
    aph: 180,
    projectedPriceCents: 460,
    crop: 'corn',
  });
  expect(enrolled.code).toBe('OK');
}

describe('disaster programme applications', () => {
  test('livestock indemnity requires insurance and an acreage report', async () => {
    const bare = await morningState('disaster-gates');
    const missing = await invokeTool(bare, 'apply_grant', {
      programId: 'livestock_indemnity',
      acres: 40,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(missing.code).toBe('DISASTER_PREREQUISITE_MISSING');

    const insured = await morningState('disaster-gates-insured');
    await withInsurance(insured);
    const stillMissing = await invokeTool(insured, 'apply_grant', {
      programId: 'livestock_indemnity',
      acres: 40,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(stillMissing.code).toBe('DISASTER_PREREQUISITE_MISSING');

    const session = await morningState('disaster-gates-ready');
    await withInsurance(session);
    await withAcreageReport(session);
    const approved = await invokeTool(session, 'apply_grant', {
      programId: 'livestock_indemnity',
      acres: 40,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(approved.code).toBe('RATES_PENDING');
    expect(approved.data).toMatchObject({
      programId: 'livestock_indemnity',
      status: 'approved',
      paymentCents: 0,
      paymentPendingRates: true,
    });
    expect(
      session.run.state.programsState?.applications.includes(
        'livestock_indemnity',
      ),
    ).toBe(true);
  });

  test('missing loss documents are rejected, not silently approved', async () => {
    const session = await morningState('disaster-docs');
    await withInsurance(session);
    await withAcreageReport(session);
    const denied = await invokeTool(session, 'apply_grant', {
      programId: 'bee_disaster',
      acres: 10,
      filedDocuments: ['apiary_inventory'],
    });
    expect(denied.code).toBe('MISSING_DOCUMENT');
  });

  test('deadline passes block late disaster applications', async () => {
    const session = await morningState('disaster-deadline');
    await withInsurance(session);
    await withAcreageReport(session);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 340 },
      },
    };
    const late = await invokeTool(session, 'apply_grant', {
      programId: 'livestock_indemnity',
      acres: 40,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(late.code).toBe('DEADLINE_PASSED');
  });
});
