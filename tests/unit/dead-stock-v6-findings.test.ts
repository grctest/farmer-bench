/** Regression tests for dead-stock disposal readiness findings (v6). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  outstandingDisposalDeaths,
  recordCareTask,
  retireDeadIndividuals,
} from '../../src/farmbench/engine/care.ts';
import { createLedgerState } from '../../src/farmbench/engine/ledger.ts';
import {
  advanceDisposalCompounding,
  disposalClock,
  staleDisposalClock,
} from '../../src/farmbench/engine/livestock-husbandry.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import {
  chooseDisposalMethod,
  predationRisk,
  registerPredation,
  uncollectedCarcassCount,
} from '../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
  IndividualAnimalState,
} from '../../src/farmbench/engine/state/types.ts';
import { advanceWasteNightTick } from '../../src/farmbench/engine/waste-system.ts';

const CLOCK = {
  yearIndex: 0,
  day: 1,
  phase: 'morning' as const,
  ticks: 0,
};

function death(
  id: string,
  day: number,
): HerdState['movements'] extends readonly (infer M)[] | undefined ? M : never {
  return { id, kind: 'death', head: 1, yearIndex: 0, day } as never;
}

function makeState(
  herdOverrides: Partial<HerdState> = {},
  clock = CLOCK,
): FarmState {
  return {
    clock,
    finance: { cashCents: 100_000 },
    ledger: createLedgerState(),
    inventory: [],
    fields: [],
    notices: [],
    neighbours: [],
    livestock: [
      {
        id: 'H-001',
        speciesId: 'layer',
        head: 10,
        healthPct: 100,
        movements: [],
        ...herdOverrides,
      } as HerdState,
    ],
    extendedSystems: {},
  } as unknown as FarmState;
}

describe('dead-stock disposal findings', () => {
  test('F1 disposal pairing survives care-ledger eviction', () => {
    const withDeath = makeState({
      movements: [death('D1', 1)],
    });
    let cured = withDeath;
    for (let index = 0; index < 25; index += 1) {
      cured = recordCareTask(cured, 'H-001', 'feed');
      cured = {
        ...cured,
        clock: { ...cured.clock, day: cured.clock.day + 1 },
      };
    }
    expect(
      outstandingDisposalDeaths(cured.livestock[0] as HerdState).length,
    ).toBe(1);

    const disposed = recordCareTask(
      { ...withDeath, clock: { ...withDeath.clock, day: 2 } },
      'H-001',
      'dispose',
    );
    let after = disposed;
    for (let index = 0; index < 25; index += 1) {
      after = recordCareTask(after, 'H-001', 'feed');
    }
    const herd = after.livestock[0] as HerdState;
    expect(outstandingDisposalDeaths(herd).length).toBe(0);
    expect(staleDisposalClock(herd, 30)).toBeNull();
  });

  test('F2 backlog is priced from the oldest outstanding death', () => {
    const state = makeState({
      movements: [death('D1', 1), death('D2', 9)],
      healthPct: 100,
    });
    const herd = state.livestock[0] as HerdState;
    const stale = staleDisposalClock(herd, 10);
    expect(stale).not.toBeNull();
    expect(stale?.daysLate).toBeGreaterThan(5);
    const clock = disposalClock({
      deathOrdinals: [1, 9],
      disposeOrdinals: [],
      clockOrdinal: 10,
      conditionSeverity: 0.1,
    });
    expect(clock.code).toBe('DISPOSAL_LATE');
    expect(clock.daysSinceDeath).toBe(9);
  });

  test('F4 manage_predation dispose retires dead individuals', () => {
    const deadAnimal = {
      id: 'A-1',
      status: 'dead',
      healthStatus: 'dead',
    } as unknown as IndividualAnimalState;
    const state = makeState({
      movements: [death('D1', 1)],
      individuals: [deadAnimal],
    });
    const registered = registerPredation(state, 'H-001');
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const disposed = chooseDisposalMethod(registered.state, 'H-001', 'render');
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) return;
    const herd = disposed.state.livestock[0] as HerdState;
    expect(herd.individuals).toEqual([]);
    expect(retireDeadIndividuals(herd)).toEqual(herd);
  });

  test('F5 a free method choice does not lower predation risk', () => {
    const state = makeState();
    const registered = registerPredation(state, 'H-001');
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const before = predationRisk(
      'fixed',
      registered.state.livestock[0] as HerdState,
      registered.state.clock,
      registered.state,
    ).probability;
    const chosen = chooseDisposalMethod(registered.state, 'H-001', 'render');
    expect(chosen.ok).toBe(true);
    if (!chosen.ok) return;
    const after = predationRisk(
      'fixed',
      chosen.state.livestock[0] as HerdState,
      chosen.state.clock,
      chosen.state,
    ).probability;
    expect(after).toBe(before);
    expect(
      uncollectedCarcassCount(chosen.state.livestock[0] as HerdState),
    ).toBe(0);
  });

  test('F7 late note names the computed deadline hours', () => {
    const clock = disposalClock({
      deathOrdinals: [1],
      disposeOrdinals: [],
      clockOrdinal: 10,
      healthPct: 100,
      diseaseSeverity: 0,
    });
    expect(clock.code).toBe('DISPOSAL_LATE');
    expect(clock.note).toContain('24 h');
  });

  test('F9 the hour window uses phase-granular elapsed time', () => {
    const clock = disposalClock({
      deathOrdinals: [1],
      disposeOrdinals: [],
      clockOrdinal: 1,
      clockTicks: 2,
      conditionSeverity: 0.5,
    });
    expect(clock.code).toBe('DISPOSAL_OK');
    expect(clock.daysSinceDeath).toBe(0.5);
  });

  test('F10 a second dispose in the same phase is an explicit rejection', () => {
    const state = makeState({
      movements: [death('D1', 1), death('D2', 1)],
    });
    const registered = registerPredation(state, 'H-001');
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const first = chooseDisposalMethod(registered.state, 'H-001', 'render');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(uncollectedCarcassCount(first.state.livestock[0] as HerdState)).toBe(
      1,
    );
    const second = chooseDisposalMethod(first.state, 'H-001', 'render');
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.code).toBe('PRECONDITION_FAILED');
  });

  test('F11 a compounded enteric outbreak is quarantined', () => {
    const state = makeState({
      movements: [death('D1', 1)],
      healthPct: 100,
    });
    const clock = {
      yearIndex: 0,
      day: 20,
      phase: 'night' as const,
      ticks: 19 * 4 + 3,
    };
    let sawDisease = false;
    for (let index = 0; index < 60; index += 1) {
      const next = advanceDisposalCompounding(state, clock, `seed-${index}`);
      const herd = next.livestock[0] as HerdState;
      if (herd.disease !== undefined) {
        sawDisease = true;
        expect(herd.disease.quarantined).toBe(true);
      }
    }
    expect(sawDisease).toBe(true);
  });

  test('F12 seeded waste seam drives the dead-stock inspection', () => {
    const state = {
      ...makeState(
        { movements: [death('D1', 1)] },
        { yearIndex: 0, day: 5, phase: 'night', ticks: 19 },
      ),
      extendedSystems: { waste: { spills: [] } },
    } as unknown as FarmState;
    const next = advanceWasteNightTick(state, state.clock);
    expect(
      next.notices.some((notice) => notice.code === 'WASTE_INSPECTION'),
    ).toBe(true);
  });

  test('F6 observation disposal slice pairs carcasses and names the tool', async () => {
    const catalog = await loadCatalogBundle();
    const base = buildStartingState(catalog);
    let state = {
      ...base,
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              movements: [
                ...(herd.movements ?? []),
                death('V6-D1', 1),
                death('V6-D2', 1),
              ],
            }
          : herd,
      ),
    };
    state = recordCareTask(state, 'H-001', 'dispose');
    const slices = buildSalesObservationSlices(state);
    const slice = slices?.disposal?.find((row) => row.herdId === 'H-001');
    expect(slice?.disposed).toBe(false);
    expect(slice?.outstandingCarcasses).toBe(1);
    expect(slice?.enablingTool).toBe('husbandry_task action:dispose');
  });

  test('F13 standingHit lowers a neighbour standing', () => {
    const neighbour = {
      id: 'N-1',
      name: 'Neighbour',
      kind: 'farm',
      standing: 80,
      complaints: 0,
      distanceKm: 2,
      bearing: 'N',
      sensitiveCrop: true,
      waterBody: false,
    };
    let sawHit = false;
    for (let day = 3; day < 40 && !sawHit; day += 1) {
      const state = {
        ...makeState(
          { movements: [death('D1', 1)] },
          {
            yearIndex: 0,
            day,
            phase: 'night' as const,
            ticks: (day - 1) * 4 + 3,
          },
        ),
        extendedSystems: { waste: { spills: [] } },
        neighbours: [neighbour],
      } as unknown as FarmState;
      const next = advanceWasteNightTick(state, state.clock);
      const notice = next.notices.find(
        (candidate) => candidate.code === 'WASTE_INSPECTION',
      );
      if (notice?.message.includes('standing 5') === true) {
        sawHit = true;
        const target = next.neighbours?.[0];
        expect(target?.standing).toBeLessThan(neighbour.standing);
      }
    }
    expect(sawHit).toBe(true);
  });
});
