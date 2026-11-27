/** Owner work capacity, hazardous exposure and deterministic injury recovery. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import {
  appendOwnerExposure,
  consumeOwnerExposure,
  ownerExposureHazard,
} from '../../../src/farmbench/engine/owner-exposure.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createOwnerWellbeing,
  ownerStatusPayload,
} from '../../../src/farmbench/engine/wellbeing-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#owner work capacity and injury exposure]]
describe('owner work capacity and injury exposure', () => {
  test('unguarded exposure raises hazard and names its cause', () => {
    const guarded = ownerExposureHazard([
      {
        id: 'A',
        kind: 'confined_space',
        guarded: true,
        sourceId: 'bin_entry',
        yearIndex: 0,
        day: 1,
      },
    ]);
    const unguarded = ownerExposureHazard([
      {
        id: 'A',
        kind: 'confined_space',
        guarded: false,
        sourceId: 'bin_entry',
        yearIndex: 0,
        day: 1,
      },
    ]);
    expect(unguarded.multiplier).toBeGreaterThan(guarded.multiplier);
    expect(unguarded.cause).toBe('bin_entry');
    expect(guarded.cause).toBeUndefined();
    expect(ownerExposureHazard([]).multiplier).toBe(1);
    const many = ownerExposureHazard(
      Array.from({ length: 10 }, (_unused, index) => ({
        id: `E-${index}`,
        kind: 'night_work' as const,
        guarded: false,
        sourceId: `task-${index}`,
        yearIndex: 0,
        day: 1,
      })),
    );
    expect(many.multiplier).toBeLessThanOrEqual(4);
    expect(many.severityBoost).toBe(2);
  });

  test('exposure events are bounded and consumed at Night', () => {
    const base = buildStartingState(catalog);
    let state = base;
    for (let index = 0; index < 25; index += 1) {
      state = appendOwnerExposure(
        state,
        {
          id: `EX-${index}`,
          kind: 'heat',
          guarded: index % 2 === 0,
          sourceId: `op-${index}`,
        },
        base.clock,
      );
    }
    expect(state.extendedSystems?.ownerExposure?.events).toHaveLength(20);
    expect(
      consumeOwnerExposure(state).extendedSystems?.ownerExposure,
    ).toBeUndefined();
  });

  test('capacity multiplier is zero while unavailable and recovers in bands', () => {
    const capacity = (
      seam: Parameters<typeof ownerStatusPayload>[0]['ownerInjury'],
    ) => ownerStatusPayload({ ownerInjury: seam }).capacityMultiplier;
    expect(capacity(undefined)).toBe(1);
    const seam = {
      unavailable: false,
      sinceDay: 1,
      sinceYearIndex: 0,
      waitingDays: 0,
      disabilityEnrolled: false,
      waitingPeriodDays: 7,
      sickPayCentsPerDay: 15000,
      severity: 1 as const,
      recoveryDaysRemaining: 2,
      kind: 'strain' as const,
    };
    expect(capacity({ ...seam, unavailable: true })).toBe(0);
    expect(capacity(seam)).toBeGreaterThan(0);
    expect(capacity(seam)).toBeLessThan(1);
    expect(capacity({ ...seam, recoveryDaysRemaining: 0 })).toBe(1);
  });

  test('a recovered owner is releaseable at Night', () => {
    const base = buildStartingState(catalog);
    const injured = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const, day: 10 },
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: createOwnerWellbeing(),
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 7,
          disabilityEnrolled: true,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
          severity: 1 as const,
          kind: 'strain' as const,
          cause: 'task-1',
          recoveryDaysRemaining: 1,
          blockedCapabilities: ['night_work' as const],
        },
      },
    };
    const labor = createLaborSystem();
    const next = labor.run(injured, {
      completedClock: injured.clock,
      seed: 'owner-recovery',
    });
    expect(next.extendedSystems?.ownerInjury?.unavailable).toBe(false);
    expect(next.extendedSystems?.ownerInjury?.recoveryDaysRemaining).toBe(0);
    expect(next.extendedSystems?.ownerInjury?.kind).toBeUndefined();
  });

  test('a vague night instruction records unguarded worker night exposure', async () => {
    const run = await createRun({ seed: 'owner-exposure-tool' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'livestock',
      skill: 1,
      hourlyWageCents: 2000,
      noShowProb: 0,
      reliabilityScore: 0.98,
    });
    expect(hire.code).toBe('OK');
    const workerId = (hire.data as { id: string }).id;
    const qualified = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId,
      specialty: 'stockperson',
    });
    expect(qualified.code).toBe('OK');
    const vague = await invokeTool(session, 'assign_task', {
      kind: 'night_check',
      workerId,
      instructionText: 'check stock',
    });
    expect(vague.code).toBe('OK');
    // A hired hand bears the night exposure; the owner seam is only charged
    // when the owner personally works the night shift.
    expect(
      (vague.data as { instructionQuality: string }).instructionQuality,
    ).toBe('vague');
    expect(
      session.run.state.workerSeams?.find((seam) => seam.workerId === workerId)
        ?.nightExposureCount,
    ).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ownerExposureHazard).not.toBeAny();
expectTypeOf(ownerStatusPayload).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
