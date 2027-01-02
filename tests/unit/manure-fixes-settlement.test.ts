/** Acceptance regressions for manure settlement, mass drawdown and AU authority fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  manureManagementStatus,
  manureStorageAnimalUnits,
} from '../../src/farmbench/engine/manure-management.ts';
import {
  advanceManureStorageNight,
  haulManure,
  manureAlerts,
  manureStorageFor,
  registerManureFacility,
} from '../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { advanceWasteNightTick } from '../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../helpers/manure-spreader.ts';

const catalog = await loadCatalogBundle();
const FACILITY = 'MF-SETTLE';

/** Starting state with a priced pit and a usable manure level. */
async function storedState(): Promise<FarmState> {
  const base = buildStartingState(catalog);
  const registered = registerManureFacility(base, FACILITY, 'pit', 10_000);
  if (!registered.ok) throw new TypeError('registration failed');
  let state = registered.state;
  for (let night = 0; night < 40; night += 1) {
    state = advanceManureStorageNight(state, state.clock, 'manure-settle');
  }
  const storage = state.extendedSystems?.manureStorage;
  if (storage === undefined) throw new TypeError('no storage seam');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        ...storage,
        facilities: storage.facilities.map((facility) => ({
          ...facility,
          levelKg: 5_000,
        })),
      },
    },
  };
}

/** A herd with a known manure pool for the drawdown test. */
function herdWithManure(id: string, manureKg: number): HerdState {
  return {
    id,
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 0,
    manureKg,
    housing: 'confined',
  };
}

// @lat: [[unit-engine#Manure fix acceptance]]
describe('manure fixes: sale settles cash once', () => {
  test('a haul-sold lot retires without a second cash credit', async () => {
    const run = await createRun({ seed: 'manure-double-credit' });
    const session = createSession(run);
    let state = session.run.state;
    const registered = registerManureFacility(state, FACILITY, 'pit', 10_000);
    if (!registered.ok) throw new TypeError('registration failed');
    state = registered.state;
    for (let night = 0; night < 40; night += 1) {
      state = advanceManureStorageNight(
        state,
        state.clock,
        'manure-double-credit',
      );
    }
    const storage = state.extendedSystems?.manureStorage;
    if (storage === undefined) throw new TypeError('no storage seam');
    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: storage.facilities.map((facility) => ({
            ...facility,
            levelKg: 5_000,
          })),
        },
      },
    };
    const sold = haulManure(state, FACILITY, 100, 5, state.clock, true);
    if (!sold.ok || sold.data.lotId === undefined) {
      throw new TypeError('haul sale failed');
    }
    session.run = { ...session.run, state: sold.state };
    const lotId = sold.data.lotId;
    const cashBefore = session.run.state.finance.cashCents;
    const first = await invokeTool(session, 'sell_bulk_lot', {
      inventoryLotId: lotId,
      qty: 100,
    });
    expect(first.code).toBe('OK');
    expect(first.data).toMatchObject({ saleSettled: true, revenueCents: 0 });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.inventory.find((lot) => lot.id === lotId)?.quantity,
    ).toBe(0);
    const second = await invokeTool(session, 'sell_bulk_lot', {
      inventoryLotId: lotId,
      qty: 100,
    });
    expect(second.code).toBe('ALREADY_SETTLED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.finance.cashCents).toBe(
      accountBalanceCents(session.run.state.ledger, 'cash'),
    );
  });
});

describe('manure fixes: single mass drawdown owner', () => {
  test('a flagged application is not debited again at Night', async () => {
    const run = await createRun({ seed: 'manure-drawdown' });
    const session = createSession(run);
    const state = session.run.state;
    const herdId = 'H-DRAW';
    const prepared: FarmState = {
      ...state,
      livestock: [herdWithManure(herdId, 10_000)],
      extendedSystems: {
        ...state.extendedSystems,
        manureStorageLastHerdKg: 10_000,
        manureStorage: {
          facilities: [
            {
              id: FACILITY,
              kind: 'pit',
              capacityKg: 10_000,
              levelKg: 5_000,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
        },
      },
    };
    session.run = { ...session.run, state: withManureSpreader(prepared) };
    const applied = await invokeTool(session, 'apply_manure', {
      herdId,
      fieldId: prepared.fields[0]?.id ?? 'F-001',
      manureKg: 1_000,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
    });
    expect(applied.code).toBe('OK');
    if (applied.code !== 'OK') throw new TypeError('apply failed');
    const record = (
      applied.data as {
        record: { storageDrawn?: boolean };
      }
    ).record;
    expect(record.storageDrawn).toBe(true);
    const levelAfterApply =
      manureStorageFor(session.run.state)?.facilities[0]?.levelKg ?? 0;
    expect(levelAfterApply).toBe(4_000);
    const night = advanceManureStorageNight(
      session.run.state,
      { ...session.run.state.clock, phase: 'night' },
      'manure-drawdown',
    );
    expect(manureStorageFor(night)?.facilities[0]?.levelKg ?? 0).toBe(4_000);
  });
});

describe('manure fixes: facility/compliance decoupling', () => {
  test('registered storage design capacity feeds the MMP AU authority', async () => {
    const state = await storedState();
    // 180 days of beef-baseline manure per AU: 600 AU needs 600 * 25 * 180 kg.
    const big = registerManureFacility(
      buildStartingState(catalog),
      'MF-LAGOON',
      'lagoon',
      2_700_000,
    );
    if (!big.ok) throw new TypeError('lagoon registration failed');
    expect(manureStorageAnimalUnits(big.state)).toBe(600);
    const status = manureManagementStatus(big.state, catalog.animals);
    expect(status.animalUnitCapacity).toBeGreaterThanOrEqual(1_000);
    expect(status.constructionPermitReviewRequired).toBe(true);
    expect(status.constructionPermitFeeQuoteCents).toBe(25_000);
    expect(status.mmpRequired).toBe(true);
    expect(status.classification).toBe('mmp_required');
    const small = registerManureFacility(
      buildStartingState(catalog),
      'MF-SMALL',
      'pit',
      1_000,
    );
    if (!small.ok) throw new TypeError('small registration failed');
    expect(manureStorageAnimalUnits(small.state)).toBe(0.22);
    expect(
      manureManagementStatus(small.state, catalog.animals)
        .constructionPermitReviewRequired,
    ).toBe(false);
    expect(state.finance.cashCents).toBeGreaterThan(0);
  });
});

describe('manure fixes: dead helpers are live', () => {
  test('alerts disclose reconciliation, overdue cadence and turn-due windrows', async () => {
    const state = await storedState();
    const withWindrow: FarmState = {
      ...state,
      livestock: [herdWithManure('H-RECON', 1_000)],
      extendedSystems: {
        ...state.extendedSystems,
        manureStorageLastHerdKg: 0,
        manureStorage: {
          ...(state.extendedSystems?.manureStorage as NonNullable<
            NonNullable<FarmState['extendedSystems']>['manureStorage']
          >),
          windrows: [
            {
              id: 'COMPOST-TEST',
              facilityId: FACILITY,
              builtYearIndex: state.clock.yearIndex,
              builtDay: state.clock.day - 10,
              feedstockKg: 1_000,
              turnCount: 0,
              temperatureC: 38,
              cured: false,
              lastTurnDay: state.clock.day - 10,
              feedstockSpeciesId: 'dairy_cow',
              finishedKg: 550,
              lostKg: 450,
            },
          ],
        },
      },
    };
    const ids = manureAlerts(withWindrow).map((alert) => alert.id);
    expect(ids).toContain('manure:reconciliation');
    expect(ids.some((id) => id.startsWith('manure:turn_due:'))).toBe(true);
  });

  test('an overdue notice-to-comply fine is charged once', async () => {
    const base = buildStartingState(catalog);
    const staged: FarmState = {
      ...base,
      clock: { ...base.clock, day: 30 },
      extendedSystems: {
        ...base.extendedSystems,
        waste: { ...(base.extendedSystems?.waste ?? {}), lastCollectionDay: 1 },
      },
      notices: [
        ...base.notices,
        {
          id: 'NOTICE-COMPLY-TEST',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          code: 'NOTICE_TO_COMPLY',
          message: 'test notice',
        },
      ],
    };
    const first = advanceWasteNightTick(staged, staged.clock);
    const fineCount = first.ledger.postings.filter((posting) =>
      posting.memo.includes('notice-to-comply'),
    ).length;
    expect(fineCount).toBe(1);
    const second = advanceWasteNightTick(first, first.clock);
    expect(
      second.ledger.postings.filter((posting) =>
        posting.memo.includes('notice-to-comply'),
      ),
    ).toHaveLength(1);
    expect(second.finance.cashCents).toBe(
      accountBalanceCents(second.ledger, 'cash'),
    );
  });
});
