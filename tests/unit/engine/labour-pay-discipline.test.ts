/** Pay, reliability and season discipline (split from `labour-verification-apiary.test.ts` for the file-size gate). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { expectedSeasonErrors } from '../../../src/farmbench/engine/labour-management.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  cdlGateForHaul,
  contractorSpecPenaltyCents,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';

const catalog = await loadCatalogBundle();

/** Base state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Invoke labor. */
function invokeLabor(state: FarmState, name: string, args: unknown) {
  const entry = laborToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (!entry) throw new Error(`missing labor tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

/** A deterministic hand: no-show probability zero, late arrivals possible. */
function hireSteady(
  state: FarmState,
  workerId: string,
  skill: number,
): FarmState {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill,
    hourlyWageCents: 2000,
    shiftHours: 8,
    reliabilityScore: 0.95,
    noShowProb: 0,
  });
  expect(hired.code).toBe('OK');
  return hired.state;
}

/** Hire unreliable. */
function hireUnreliable(
  state: FarmState,
  workerId: string,
  skill: number,
): FarmState {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill,
    hourlyWageCents: 1600,
    shiftHours: 8,
    reliabilityScore: 0.62,
    noShowProb: 0,
  });
  expect(hired.code).toBe('OK');
  return hired.state;
}

describe('pay, reliability and season discipline', () => {
  test('a trained reliable crew beats day-hire churn on error rate', () => {
    const steady = expectedSeasonErrors(
      {
        skill: 1.2,
        reliability: 0.95,
        supervised: true,
        trainingDaysCompleted: 5,
      },
      90,
    );
    const churn = expectedSeasonErrors(
      { skill: 0.4, reliability: 0.62, supervised: false },
      90,
    );
    expect(steady).toBeLessThan(churn);
    expect(churn - steady).toBeGreaterThan(10);
  });

  test('bonuses and raises lift morale so good hands stay through the peak', () => {
    const state = hireSteady(baseState(), 'W-P1', 1.0);
    const moraleBefore =
      state.labour?.workers.find((w) => w.id === 'W-P1')?.morale ?? 75;
    const bonused = invokeLabor(state, 'pay_bonus', {
      workerId: 'W-P1',
      bonusCents: 5000,
      raisePct: 5,
    });
    expect(bonused.code).toBe('OK');
    const data = bonused.data as { moraleGain: number; morale: number };
    expect(data.moraleGain).toBeGreaterThan(0);
    expect(data.morale).toBeGreaterThan(moraleBefore);
  });

  test('reliable hands grade good work while churn grades poor', () => {
    let state = hireSteady(baseState(), 'W-P2', 1.5);
    state = hireUnreliable(state, 'W-P3', 0.35);
    const good = invokeLabor(state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-P2',
      instructionText:
        'Walk the north fence on field F-001 and report every break found.',
      targetId: 'F-001',
    });
    const poor = invokeLabor(good.state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-P3',
      instructionText:
        'Walk the north fence on field F-001 and report every break found.',
      targetId: 'F-001',
    });
    expect((good.data as { workQuality: string }).workQuality).toBe('good');
    expect((poor.data as { workQuality: string }).workQuality).toBe('poor');
  });

  test('CDL and contractor terms are priced, not rebuilt', () => {
    const local = cdlGateForHaul({
      distanceKm: 10,
      exemptMiles: 150,
      certifications: [],
    });
    expect(local.code).toBe('OK');
    const far = cdlGateForHaul({
      distanceKm: 500,
      exemptMiles: 150,
      certifications: [],
    });
    expect(far.code).toBe('REGULATORY_BLOCK');
    const licensed = cdlGateForHaul({
      distanceKm: 500,
      exemptMiles: 150,
      certifications: ['cdl'],
    });
    expect(licensed.code).toBe('OK');
    expect(contractorSpecPenaltyCents(10000)).toBe(2500);
  });
});
