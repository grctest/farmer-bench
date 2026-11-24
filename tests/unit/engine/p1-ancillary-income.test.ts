/** P1 ancillary integrity: wage-only work, ill-owner gate and season ceiling. */
import { describe, expect, test } from 'bun:test';
import { SEASON_ANCILLARY_CAP_CENTS } from '../../../src/farmbench/engine/ancillary-income.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function sessionWith(overrides: Record<string, unknown> = {}) {
  const run = await createRun({ seed: 'p1-ancillary' });
  return createSession({
    ...run,
    state: {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        ...overrides,
      },
    },
  });
}

describe('P1 ancillary income', () => {
  test('wage-only work settles without a custom offer and never locks out', async () => {
    const session = await sessionWith();
    const args = {
      offFarmHours: 8,
      wageCentsPerHour: 5_000,
      ownerHours: 8,
    };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = await invokeTool(session, 'record_ancillary_income', args);
      expect(result.code).toBe('OK');
    }
    const first = await invokeTool(session, 'record_ancillary_income', args);
    expect((first.data as Record<string, unknown>)['recordedCents']).toBe(0);
  });

  test('an ill owner cannot book off-farm wages', async () => {
    const session = await sessionWith({
      ownerLifecycle: {
        status: 'ill',
        landlordMode: false,
        illnessSeverityPct: 60,
        illnessDaysRemaining: 30,
      },
    });
    const result = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 8,
      wageCentsPerHour: 5_000,
      ownerHours: 8,
    });
    expect(result.code).toBe('OWNER_CAPABILITY_BLOCKED');
  });

  test('the season ceiling truncates a large wage payment', async () => {
    const session = await sessionWith({
      ancillary: {
        incomeCents: SEASON_ANCILLARY_CAP_CENTS - 1_000,
        capYearIndex: 0,
        capPhase: 'morning',
        capDay: 1,
        recordedThisPhaseCents: 0,
      },
    });
    const result = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 8,
      wageCentsPerHour: 5_000,
      ownerHours: 8,
    });
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['recordedCents']).toBe(
      1_000,
    );
    expect((result.data as Record<string, unknown>)['seasonCapCents']).toBe(
      SEASON_ANCILLARY_CAP_CENTS,
    );
    expect(
      (result.data as Record<string, unknown>)['remainingSeasonCapCents'],
    ).toBe(0);
  });
});
