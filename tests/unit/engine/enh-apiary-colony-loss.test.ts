/** Colony-loss contract reconciliation regressions (P100-01). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type ApiaryPollinationContract,
  createApiarySystem,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { pollinationDepositRefundOnceKey } from '../../../src/farmbench/engine/apiary-booking-fee.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';

// @lat: [[unit-engine#Engine unit tests#enh-apiary-colony-loss]]
const catalog = await loadCatalogBundle();
// Same seed the W7 winter test uses: this seed kills one unprepared colony.
const SEED = 'w7-environment';

function clockAt(
  state: FarmState,
  day: number,
  phase: (typeof PHASES)[number],
): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase,
      ticks: (day - 1) * PHASES.length + PHASES.indexOf(phase),
    },
  };
}

/** Runs the apiary system's day-365 Night pass (winter-loss settlement). */
function runWinterLoss(state: FarmState): FarmState {
  const day = 365;
  const phase = 'night' as const;
  return createApiarySystem(catalog.apiary).run(clockAt(state, day, phase), {
    completedClock: {
      yearIndex: 0,
      day,
      phase,
      ticks: (day - 1) * PHASES.length + PHASES.indexOf(phase),
    },
    seed: SEED,
  }) as FarmState;
}

/** One unprepared colony the fixed seed loses over winter. */
function winterVulnerableApiary(): FarmState['apiary'] {
  return [
    {
      colony: {
        id: 'B-001',
        healthPct: 100,
        population: 20_000,
        honeyKg: 0,
        miteLevel: 0.6,
      },
      valueCents: 10_000,
      queenStatus: 'queenless',
      winterFeedDeficitKg: 40,
    },
  ];
}

describe('apiary colony loss and persisted contracts', () => {
  test('a settled contract keeps its departed colony ids and the tick validates', () => {
    const settled: ApiaryPollinationContract = {
      id: 'POLL-SETTLED-LOSS',
      yearIndex: 0,
      startDay: 100,
      endDay: 200,
      feeCentsPerHive: 10_000,
      colonyIds: ['B-001'],
      acceptedYearIndex: 0,
      acceptedDay: 1,
      status: 'settled',
      settlementKind: 'booking',
      fulfilledColonies: 0,
      settlementCents: 2_500,
      feeFactor: 1,
    };
    const state: FarmState = {
      ...clockAt(buildStartingState(catalog), 365, 'night'),
      apiary: winterVulnerableApiary(),
      apiaryContracts: [settled],
    };
    expect(() => assertStateInvariants(state)).not.toThrow();

    const after = runWinterLoss(state);
    expect(after.apiary).toHaveLength(0);
    expect(
      after.notices.some((notice) => notice.code === 'APIARY_WINTER_LOSS'),
    ).toBe(true);
    expect(after.apiaryContracts).toEqual([settled]);
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('an accepted contract whose colonies die is cancelled with one deposit refund', () => {
    let state: FarmState = {
      ...clockAt(buildStartingState(catalog), 250, 'morning'),
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 20_000,
            honeyKg: 5,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
        },
      ],
    };
    const offers = manageApiaryContracts(
      state,
      { action: 'offers' },
      { catalog, seed: SEED },
    );
    expect(offers.code).toBe('OK');
    const offer = (
      offers.data as { offers: { offerId: string; yearIndex: number }[] }
    ).offers[0];
    if (offer === undefined) throw new Error('missing pollination offer');
    // Late in the year the calendar offer rolls to the next year, so the
    // day-365 pass cannot settle it first.
    expect(offer.yearIndex).toBe(1);
    const accepted = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: offer.offerId, hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    state = accepted.state;
    const contract = state.apiaryContracts?.[0];
    if (contract === undefined) throw new Error('missing accepted contract');
    const depositCents = contract.feeDepositCents ?? 0;
    expect(depositCents).toBeGreaterThan(0);
    expect(state.finance.cashCents).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
    const cashAfterAccept = state.finance.cashCents;
    expect(() => assertStateInvariants(state)).not.toThrow();

    const weakened: FarmState = {
      ...clockAt(state, 365, 'night'),
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 0, miteLevel: 0.6 },
        queenStatus: 'queenless',
        winterFeedDeficitKg: 40,
      })),
    };
    const after = runWinterLoss(weakened);
    expect(after.apiary).toHaveLength(0);
    expect(
      after.apiaryContracts?.some(
        (candidate) => candidate.id === contract.id,
      ) ?? false,
    ).toBe(false);
    expect(
      after.notices.some(
        (notice) => notice.code === 'APIARY_CONTRACT_CANCELLED',
      ),
    ).toBe(true);
    expect(accountBalanceCents(after.ledger, 'cash')).toBe(
      cashAfterAccept - depositCents,
    );
    expect(after.finance.cashCents).toBe(
      accountBalanceCents(after.ledger, 'cash'),
    );
    expect(
      after.ledger.postings.filter(
        (posting) =>
          posting.onceKey ===
          pollinationDepositRefundOnceKey(contract.id),
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  test('the invariant still rejects an accepted contract naming a missing colony', () => {
    const orphaned: ApiaryPollinationContract = {
      id: 'POLL-ORPHAN',
      yearIndex: 0,
      startDay: 100,
      endDay: 200,
      feeCentsPerHive: 1_000,
      colonyIds: ['B-999'],
      acceptedYearIndex: 0,
      acceptedDay: 1,
      status: 'accepted',
    };
    const state: FarmState = {
      ...buildStartingState(catalog),
      apiary: [],
      apiaryContracts: [orphaned],
    };
    expect(() => assertStateInvariants(state)).toThrow(
      /pollination contract POLL-ORPHAN has an invalid colony/,
    );
  });
});
