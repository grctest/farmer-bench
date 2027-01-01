/** Owned-slice regressions: brooder accounting, predation attribution, evasion fines and indemnity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  createLedgerState,
} from '../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  postEvasionFine,
  UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
} from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-01';

function startState(): FarmState {
  return buildStartingState(catalog);
}

function tickNight(state: FarmState, seed = SEED): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

// @lat: [[livestock-systems#Welfare and husbandry]]
describe('brooder micro-environment accounting', () => {
  const husbandryInput = {
    seed: SEED,
    day: 10,
    yearIndex: 0,
    phase: 'night',
    night: true,
    clockOrdinal: 10,
  };

  function omitHerdFields(
    herd: HerdState,
    drop: { brooderTempC?: boolean; daysSinceBirth?: boolean },
  ): HerdState {
    const { brooderTempC, daysSinceBirth, ...rest } = herd;
    return {
      ...rest,
      ...(drop.brooderTempC === true || brooderTempC === undefined
        ? {}
        : { brooderTempC }),
      ...(drop.daysSinceBirth === true || daysSinceBirth === undefined
        ? {}
        : { daysSinceBirth }),
    };
  }

  function brooderHerd(config: {
    brooderTempC: number | null;
    daysSinceBirth: number | null;
  }): HerdState {
    const herd = startState().livestock[0];
    if (herd === undefined) throw new Error('missing starting herd');
    const stripped = omitHerdFields(herd, {
      brooderTempC: true,
      daysSinceBirth: true,
    });
    const base: HerdState = {
      ...stripped,
      speciesId: 'broiler',
      head: 1000,
      newbornHead: 50,
      shelterKind: 'barn',
    };
    const aged: HerdState =
      config.daysSinceBirth === null
        ? base
        : { ...base, daysSinceBirth: config.daysSinceBirth };
    return config.brooderTempC === null
      ? aged
      : { ...aged, brooderTempC: config.brooderTempC };
  }

  test('a brooder fault charges the young cohort once, not the whole herd twice', () => {
    const cold = herdDiscipline(
      brooderHerd({ brooderTempC: 24, daysSinceBirth: 5 }),
      husbandryInput,
    );
    const warm = herdDiscipline(
      brooderHerd({ brooderTempC: 33, daysSinceBirth: 5 }),
      husbandryInput,
    );
    // Only the 50-head chick cohort is exposed: ceil(50 * 0.02) = 1.
    expect(cold.headLost - warm.headLost).toBe(1);
    // The brooder rate is settled through headLost only, never again as a
    // herd-wide mortality rate.
    expect(cold.mortalityRate).toBe(warm.mortalityRate);
  });

  test('no recorded brooder means no fabricated brooder reading', () => {
    const unset = herdDiscipline(
      brooderHerd({ brooderTempC: null, daysSinceBirth: 5 }),
      husbandryInput,
    );
    expect(unset.notices.some((notice) => notice.includes('brooder'))).toBe(
      false,
    );
  });

  test('a leftover brooder reading on an adult flock is ignored', () => {
    const adult = herdDiscipline(
      brooderHerd({ brooderTempC: 5, daysSinceBirth: null }),
      husbandryInput,
    );
    expect(adult.notices.some((notice) => notice.includes('brooder'))).toBe(
      false,
    );
    expect(adult.headLost).toBe(0);
  });
});

// @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
describe('predation loss attribution', () => {
  function stateWithKillEvents(days: readonly number[]): FarmState {
    const base = startState();
    return {
      ...base,
      clock: { ...base.clock, day: 100, yearIndex: 0 },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        feedReserveKg: 5_000,
        feedReserveValueCents: 150_000,
        waterReserveL: 50_000,
        predation: {
          events: days.map((day, index) => ({
            id: `PRED-${index}`,
            predatorId: 'fox',
            yearIndex: 0,
            day,
            kind: 'kill' as const,
            head: 2,
          })),
          controls: [],
        },
      })),
    };
  }

  test('historical kill events are not re-counted every night', () => {
    const after = tickNight(stateWithKillEvents([99]));
    expect(after.livestock[0]?.predationLossCents).toBe(0);
  });

  test("tonight's kill event is still attributed", () => {
    const after = tickNight(stateWithKillEvents([100]));
    expect(after.livestock[0]?.predationLossCents).toBeGreaterThan(0);
  });
});

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
describe('unreported-movement fine settlement', () => {
  test('a cashless evasion posts to payable and is marked paid once', () => {
    const base = startState();
    const state: FarmState = {
      ...base,
      ledger: createLedgerState(),
      finance: { ...base.finance, cashCents: 0 },
    };
    const evasion = { pathogen: 'high_path_ai', movementId: 'MV-TEST-1' };
    const first = postEvasionFine(state, evasion);
    expect(first.posted).toBe(true);
    expect(first.fineCents).toBe(UNREPORTED_MOVEMENT_EVASION_FINE_CENTS);
    expect(accountBalanceCents(first.state.ledger, 'accounts_payable')).toBe(
      UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
    expect(accountBalanceCents(first.state.ledger, 'cash')).toBe(0);
    expect(
      first.state.extendedSystems?.livestockEvasionFines?.['MV-TEST-1'],
    ).toBe(true);

    const second = postEvasionFine(first.state, evasion);
    expect(second.posted).toBe(false);
    expect(accountBalanceCents(second.state.ledger, 'accounts_payable')).toBe(
      UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
  });

  test('cash on hand pays the fine without a payable', () => {
    const state = startState();
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const result = postEvasionFine(state, {
      pathogen: 'high_path_ai',
      movementId: 'MV-TEST-2',
    });
    expect(result.posted).toBe(true);
    expect(accountBalanceCents(result.state.ledger, 'accounts_payable')).toBe(
      0,
    );
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(
      cashBefore - UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
  });
});

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
describe('depopulation indemnity and evasion', () => {
  function reportedState(): FarmState {
    const base = startState();
    const seeded: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) => ({
        ...herd,
        disease: {
          pathogen: 'foot_and_mouth',
          severity: 0.3,
          daysRemaining: 14,
          quarantined: true,
        },
      })),
    };
    const reported = manageLivestock(
      seeded,
      { action: 'report_disease', herdId: 'H-001', pathogen: 'foot_and_mouth' },
      { catalog },
    );
    expect(reported.code).toBe('OK');
    return reported.state;
  }

  test('an evading herd forfeits the depopulation indemnity', () => {
    const reported = reportedState();
    const marked: FarmState = {
      ...reported,
      livestock: reported.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              evasionMarker: {
                pathogen: 'high_path_ai',
                movementId: 'MV-EVADE-1',
                day: reported.clock.day,
                yearIndex: reported.clock.yearIndex,
              },
            }
          : herd,
      ),
    };
    const depopulated = manageLivestock(
      marked,
      {
        action: 'depopulate',
        herdId: 'H-001',
        head: 10,
        reason: 'regulator order',
      },
      { catalog },
    );
    expect(depopulated.code).toBe('OK');
    const data = depopulated.data as {
      indemnityCents: number;
      indemnityForfeited?: boolean;
      indemnityRate: number;
    };
    expect(data.indemnityCents).toBe(0);
    expect(data.indemnityForfeited).toBe(true);
    expect(data.indemnityRate).toBe(0);
    expect(accountBalanceCents(depopulated.state.ledger, 'gov_payments')).toBe(
      accountBalanceCents(reported.ledger, 'gov_payments'),
    );
  });

  test('a clean herd keeps the calibrated indemnity', () => {
    const reported = reportedState();
    const depopulated = manageLivestock(
      reported,
      {
        action: 'depopulate',
        herdId: 'H-001',
        head: 10,
        reason: 'regulator order',
      },
      { catalog },
    );
    expect(depopulated.code).toBe('OK');
    const data = depopulated.data as {
      indemnityCents: number;
      indemnityForfeited?: boolean;
    };
    expect(data.indemnityCents).toBeGreaterThan(0);
    expect(data.indemnityForfeited).toBeUndefined();
  });
});

// @lat: [[tool-catalog#Field and animals]]
describe('manage_livestock tool description', () => {
  test('lists the feed-safety action the handler accepts', () => {
    const tool = listTools().find(
      (candidate) => candidate.name === 'manage_livestock',
    );
    expect(tool?.description).toContain('manage_feed_safety');
  });
});
