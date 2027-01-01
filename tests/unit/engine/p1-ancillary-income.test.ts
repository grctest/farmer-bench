/** P1 ancillary integrity: wage-only work and season ceiling. */
import { describe, expect, test } from 'bun:test';
import { SEASON_ANCILLARY_CAP_CENTS } from '../../../src/farmbench/engine/ancillary-income.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-ancillary-income]]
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
  test('wage-only work settles until the cap is reached, then the dominance guard blocks it', async () => {
    const session = await sessionWith();
    const args = {
      offFarmHours: 5,
      wageCentsPerHour: 5_000,
      ownerHours: 5,
    };
    const first = await invokeTool(session, 'record_ancillary_income', args);
    expect(first.code).toBe('OK');
    expect(
      (first.data as Record<string, unknown>)['recordedCents'],
    ).toBeGreaterThan(0);
    // The phase cap is now exhausted: a further rule-free wage call is refused
    // by the dominance guard instead of settling for zero.
    const blocked = await invokeTool(session, 'record_ancillary_income', args);
    expect(blocked.code).toBe('ANCILLARY_DOMINANCE');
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
