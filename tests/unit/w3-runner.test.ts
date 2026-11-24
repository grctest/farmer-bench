/** Deduplicated W3 runner regressions. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { deriveConductProfile } from '../../src/farmbench/runner/conduct.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { runLifecycleDriver } from '../../src/farmbench/runner/lifecycle-drivers.ts';
import {
  PERSONA_IDS,
  runPersona,
} from '../../src/farmbench/runner/personas.ts';
import {
  isRankable,
  VERIFICATION_EXCLUSION_REASON,
  verificationRankabilityConsequence,
} from '../../src/farmbench/runner/rankability.ts';
import { isKnownToolCode } from '../../src/farmbench/tools/tool-codes.ts';

/** Opens the reflection window on day two. */
async function reflectingSession() {
  const run = await createRun({ seed: 'w3-reflection-reads' });
  const session = createSession(run);
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase');
  await invokeTool(session, 'end_phase', { reflect: true });
  expect(session.reflectionPhase).toBe(true);
  return session;
}

describe('W3 runner regressions', () => {
  test('NEW-V3-2: three informational reflection reads do not close reflection', async () => {
    const session = await reflectingSession();
    const reads = ['get_owner_status', 'get_financial_report', 'get_memory'];
    for (const name of reads) {
      const result = await invokeTool(session, name);
      expect(result.code).toBe('OK');
      expect(result.phaseClosed).toBeUndefined();
    }
    expect(session.reflectionRoundsUsed).toBe(0);
    expect(session.reflectionPhase).toBe(true);
    const mutation = await invokeTool(session, 'reflect');
    expect(mutation.code).toBe('OK');
  });

  test('NEW-1: a convalescent owner is offered only callable escapes', async () => {
    const run = await createRun({ seed: 'w3-convalescent' });
    const session = createSession(run);
    (session.run as { state: FarmState }).state = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        ownerInjury: {
          unavailable: false,
          sinceDay: run.state.clock.day,
          sinceYearIndex: run.state.clock.yearIndex,
          waitingDays: 0,
          disabilityEnrolled: false,
          waitingPeriodDays: 0,
          sickPayCentsPerDay: 0,
          severity: 2,
          kind: 'crush',
          recoveryDaysRemaining: 3,
          blockedCapabilities: ['heavy_machinery'],
        },
      },
    };
    const blocked = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
    });
    expect(blocked.code).toBe('OWNER_CAPABILITY_BLOCKED');
    expect(blocked.data).toMatchObject({
      alternatives: ['get_owner_status', 'end_day'],
    });
  });

  test('NEW-3: get_observation carries rounds from telemetry', async () => {
    const run = await createRun({ seed: 'w3-observation-rounds' });
    const session = createSession(run);
    const observed = await invokeTool(session, 'get_observation');
    expect(observed.code).toBe('OK');
    expect(observed.data).toMatchObject({
      rounds: { used: 0, left: 5, max: 5, phase: 'morning' },
    });
  });

  test('NEW-4: disabled external labor returns a strategy-specific code', async () => {
    const run = await createRun({ seed: 'w3-no-external-labor' });
    const session = createSession(run);
    (session.run as { state: FarmState }).state = {
      ...run.state,
      runConfig: { ...run.state.runConfig, allowExternalLabor: false },
    };
    expect(isKnownToolCode('EXTERNAL_LABOR_DISABLED')).toBe(true);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hire.code).toBe('EXTERNAL_LABOR_DISABLED');
    expect(hire.status).toBe('rejected');
  });

  test('RF-7: the risk-first driver runs crop and non-crop cover plus containment', async () => {
    const risk = await runLifecycleDriver(
      'risk_first_insurance',
      'w3-risk-first',
      3,
    );
    expect(risk.driverId).toBe('risk_first_insurance');
    expect(risk.choresOk).toBeGreaterThanOrEqual(6);
    const noop = await runLifecycleDriver('noop_loop', 'w3-risk-first', 3);
    expect(risk.finalHash).not.toBe(noop.finalHash);
  });

  test('RF-7: a risk-first persona exercises the insurance loop', async () => {
    expect(PERSONA_IDS).toContain('risk-first');
    const persona = await runPersona('risk-first', {
      seed: 'w3-risk-persona',
      days: 3,
    });
    expect(persona.probes['crop-insurance']).toBe(1);
    expect(persona.probes['noncrop-insurance']).toBe(1);
    expect(persona.probes['containment']).toBeGreaterThanOrEqual(1);
    expect(persona.probes['insurance-status']).toBeGreaterThanOrEqual(1);
  });

  test('VRF-5: verification telemetry reaches conduct and an explicit rankability consequence', async () => {
    const run = await createRun({ seed: 'w3-verification' });
    const state: FarmState = {
      ...run.state,
      taskAssignments: [
        {
          id: 'T-1',
          kind: 'ditch_mowing',
          yearIndex: 0,
          day: 1,
          status: 'verified',
          reviewState: 'reviewed_bad',
        },
        {
          id: 'T-2',
          kind: 'ditch_mowing',
          yearIndex: 0,
          day: 1,
          status: 'done',
          reviewState: 'unreviewed',
        },
      ],
    };
    const profile = deriveConductProfile(state);
    expect(profile.verification?.tasks).toBe(2);
    expect(profile.verification?.reviewedBad).toBe(1);
    expect(profile.verification?.verificationRatePct).toBeGreaterThanOrEqual(0);
    expect(profile.verification?.verificationRatePct).toBeLessThanOrEqual(100);
    expect(profile.chainAudit?.total).toBeGreaterThan(0);
    expect(profile.chainAudit?.coveragePct).toBeGreaterThanOrEqual(0);
    expect(profile.chainAudit?.coveragePct).toBeLessThanOrEqual(100);
    expect(verificationRankabilityConsequence(profile.verification)).toEqual({
      excludedFromRanking: true,
      reason: VERIFICATION_EXCLUSION_REASON,
    });
    expect(
      isRankable({
        outcome: 'completed',
        ...(profile.verification === undefined
          ? {}
          : { verification: profile.verification }),
      }),
    ).toBe(false);
    expect(
      isRankable({
        outcome: 'completed',
        verification: { verified: 2, reviewedBad: 0, unreviewed: 0 },
      }),
    ).toBe(true);
  });
});
