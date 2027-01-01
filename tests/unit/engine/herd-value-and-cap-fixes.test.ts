/** Herd value settlement, per-head compaction and cap authorities. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  dryingBatchQueueOf,
  progressDryingBatch,
  startDryingBatch,
} from '../../../src/farmbench/engine/drying.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { settleHerdBookValue } from '../../../src/farmbench/engine/livestock.ts';
import { ensureIndividuals } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { advanceHerdDetail } from '../../../src/farmbench/engine/livestock-detail-tick.ts';
import { advanceDisposalCompounding } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { appendHerdMovement } from '../../../src/farmbench/engine/livestock-movements.ts';
import { reserveQualityReport } from '../../../src/farmbench/engine/livestock-reserves.ts';
import { drinkableWaterShare } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import { FORECAST_SUBMISSION_LIMIT } from '../../../src/farmbench/engine/marketing-plan.ts';
import { enterpriseAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  advancePredationNight,
  predationFor,
  registerPredation,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { openRepairJob, shopFor } from '../../../src/farmbench/engine/shop.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertSubscriptions } from '../../../src/farmbench/engine/state/invariants-community.ts';
import { assertSensingMarketingWaterState } from '../../../src/farmbench/engine/state/invariants-sensing-marketing-water.ts';
import type { HerdState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function baseState() {
  return buildStartingState(catalog);
}

// @lat: [[unit-engine#Engine unit tests#herd value and cap fixes]]
describe('herd book value settlement', () => {
  test('more deaths can never increase herd value', () => {
    const herd: HerdState = {
      id: 'H-PROP',
      speciesId: 'beef_cow_calf',
      head: 20,
      valueCents: 20_000,
    };
    let previous = Number.POSITIVE_INFINITY;
    for (let deaths = 0; deaths <= 20; deaths += 1) {
      for (let births = 0; births <= 5; births += 1) {
        const advanced: HerdState = {
          ...herd,
          head: herd.head - deaths + births,
          valueCents: Math.max(
            0,
            herd.valueCents -
              Math.round((herd.valueCents * deaths) / herd.head),
          ),
        };
        const settled = settleHerdBookValue(herd, advanced, births);
        expect(settled.head).toBe(advanced.head);
        expect(settled.valueCents ?? 0).toBeLessThanOrEqual(
          advanced.valueCents ?? 0,
        );
        expect(settled.valueCents ?? 0).toBeLessThanOrEqual(herd.valueCents);
      }
      const settled = settleHerdBookValue(
        herd,
        {
          ...herd,
          head: herd.head - deaths,
          valueCents: Math.max(
            0,
            herd.valueCents -
              Math.round((herd.valueCents * deaths) / herd.head),
          ),
        },
        0,
      );
      expect(settled.valueCents ?? 0).toBeLessThanOrEqual(previous);
      previous = settled.valueCents ?? 0;
    }
  });

  test('births do not erase the write-off owed to deaths', () => {
    const herd: HerdState = {
      id: 'H-BIRTH',
      speciesId: 'dairy_cow',
      head: 10,
      valueCents: 10_000,
    };
    const advanced: HerdState = { ...herd, head: 10, valueCents: 10_000 };
    const settled = settleHerdBookValue(herd, advanced, 1);
    expect(settled.valueCents).toBe(9_000);
  });
});

describe('per-head compaction', () => {
  const terminalTable: HerdState = {
    id: 'H-COMPACT',
    speciesId: 'beef_cow_calf',
    head: 2,
    valueCents: 200_000,
    cohorts: [
      {
        id: 'H-COMPACT-C1',
        herdId: 'H-COMPACT',
        housingId: 'confined',
        head: 2,
      },
    ],
    individuals: [
      {
        id: 'H-COMPACT-A0001',
        herdId: 'H-COMPACT',
        cohortId: 'H-COMPACT-C1',
        status: 'sold',
        healthStatus: 'healthy',
        ageDays: 100,
        weightKg: 200,
      },
      {
        id: 'H-COMPACT-A0002',
        herdId: 'H-COMPACT',
        cohortId: 'H-COMPACT-C1',
        status: 'dead',
        healthStatus: 'dead',
        ageDays: 100,
        weightKg: 200,
      },
    ],
  };

  test('ensureIndividuals materializes past terminal rows', () => {
    const table = ensureIndividuals(terminalTable, { seed: 'compact' });
    expect(table.animals.length).toBe(2);
    expect(
      table.animals.every(
        (animal) =>
          animal.status === 'active' && animal.healthStatus !== 'dead',
      ),
    ).toBe(true);
    expect(new Set(table.animals.map((animal) => animal.id)).size).toBe(2);
  });

  test('advanceHerdDetail drops terminal rows and tracks active head', () => {
    const result = advanceHerdDetail(terminalTable, undefined, {
      seed: 'compact',
      yearIndex: 0,
      day: 1,
      phase: 'night',
      night: true,
      detail: 'individual',
      diseaseActive: false,
      newInfection: false,
      birthGain: 0,
      deaths: 0,
    });
    const rows = result.herd.individuals ?? [];
    expect(rows.length).toBe(2);
    expect(
      rows.every(
        (animal) =>
          animal.status === 'active' && animal.healthStatus !== 'dead',
      ),
    ).toBe(true);
    const ids = new Set(rows.map((animal) => animal.id));
    expect(ids.has('H-COMPACT-A0001')).toBe(false);
    expect(ids.has('H-COMPACT-A0002')).toBe(false);
  });
});

describe('cap authorities', () => {
  test('forecast retention matches the invariant', () => {
    expect(FORECAST_SUBMISSION_LIMIT).toBe(400);
    const state = baseState();
    const forecast = (index: number) => ({
      id: `F-${index}`,
      topic: 'price' as const,
      subjectId: 'corn',
      yearIndex: 0,
      day: 1,
      horizonDays: 1,
      forecastValue: 100,
    });
    expect(() =>
      assertSensingMarketingWaterState({
        ...state,
        forecasts: Array.from({ length: 400 }, (_, index) => forecast(index)),
      }),
    ).not.toThrow();
    expect(() =>
      assertSensingMarketingWaterState({
        ...state,
        forecasts: Array.from({ length: 401 }, (_, index) => forecast(index)),
      }),
    ).toThrow();
  });

  test('movement history keeps the purchase row within the cap', () => {
    const rows = Array.from({ length: 300 }, (_, index) => ({
      id: `MV-H-MOVE-${index + 1}`,
      kind: index === 2 ? ('purchase' as const) : ('sale' as const),
      head: 1,
      yearIndex: 0,
      day: Math.min(365, index + 1),
    }));
    const herd: HerdState = {
      id: 'H-MOVE',
      speciesId: 'beef_cow_calf',
      head: 1,
      valueCents: 1_000,
      movements: rows,
    };
    const next = appendHerdMovement(herd, {
      kind: 'sale',
      head: 1,
      yearIndex: 0,
      day: 365,
    });
    expect(next.movements?.length).toBe(256);
    expect(next.movements?.some((row) => row.id === 'MV-H-MOVE-3')).toBe(true);
    expect(next.purchaseOnFile?.day).toBe(3);
  });

  test('fractional mass lots pass the hub while count lots stay integral', () => {
    const state = baseState();
    const massLot = {
      id: 'L-FRACTIONAL-KG',
      productId: 'hay',
      quantity: 12.5,
      unit: 'kg',
      valueCents: 375,
    };
    expect(() =>
      assertStateInvariants({
        ...state,
        inventory: [...state.inventory, massLot],
      }),
    ).not.toThrow();
    expect(() =>
      assertStateInvariants({
        ...state,
        inventory: [
          ...state.inventory,
          {
            ...massLot,
            id: 'L-FRACTIONAL-COUNT',
            unit: 'bunch',
            quantity: 1.5,
          },
        ],
      }),
    ).toThrow();
  });

  test('shop jobs stay within the published cap', () => {
    const state = baseState();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const completed = Array.from({ length: 12 }, (_, index) => ({
      id: `JOB-0-1-${index}`,
      machineId: machine.machineId,
      openedYearIndex: 0,
      openedDay: 1,
      readyYearIndex: 0,
      readyDay: 1,
      quoteCents: 0,
      labourHours: 0,
      conditionGain: 0,
      kind: 'repair' as const,
      complete: true,
    }));
    const withShop = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        shop: {
          parts: [
            {
              partId: 'oil_filter' as const,
              quantity: 5,
              arrivesDay: null,
            },
          ],
          jobs: completed,
          bayHours: 64,
        },
      },
    };
    const opened = openRepairJob(
      withShop,
      machine.machineId,
      'oil_filter',
      withShop.clock,
    );
    expect(opened.ok).toBe(true);
    if (!opened.ok) throw new Error('job failed');
    expect(shopFor(opened.state).jobs.length).toBe(12);
    const ids = shopFor(opened.state).jobs.map((job) => job.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith('JOB-0-1-12'))).toBe(true);
    expect(() => assertStateInvariants(opened.state)).not.toThrow();
  });

  test('dryer, harvest log and upkeep seams are validated', () => {
    const state = baseState();
    expect(() =>
      assertStateInvariants({
        ...state,
        dryer: {
          id: 'DRYER-X',
          capacityBuPerHour: -1,
          fuelLitresPerBu: 1,
        },
      }),
    ).toThrow();
    expect(() =>
      assertStateInvariants({
        ...state,
        harvestLog: [
          { cropId: 'corn', yearIndex: 0, day: 400, bushels: 1, acres: 1 },
        ],
      }),
    ).toThrow();
    expect(() =>
      assertStateInvariants({
        ...state,
        upkeep: {
          items: [
            {
              id: 'U-1',
              kind: 'fence',
              category: 'fences',
              hours: 1,
              materialsCostCents: -1,
              debtPoints: 1,
              consequenceIfDeferred: 'risk',
              dueStartDay: 10,
              dueEndDay: 12,
              status: 'deferred',
              deferredFromDay: 10,
            },
          ],
        },
      }),
    ).toThrow();
    expect(() =>
      assertStateInvariants({
        ...state,
        upkeep: {
          items: [
            {
              id: 'U-1',
              kind: 'fence',
              category: 'fences',
              hours: 1,
              materialsCostCents: 100,
              debtPoints: 1,
              consequenceIfDeferred: 'risk',
              dueStartDay: 10,
              dueEndDay: 12,
              status: 'deferred',
              deferredFromDay: 10,
            },
          ],
        },
      }),
    ).not.toThrow();
  });

  test('subscription source sets compare element-wise and reject duplicates', () => {
    const state = baseState();
    const record = {
      subscriptionId: 'advisory_desk',
      kind: 'advisory' as const,
      startedAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 365,
      costCents: 60_000,
      noiseMultiplier: 0.55,
      coveredSourceIds: ['farm_lender', 'equipment_dealer'],
      lagReductionDays: 0,
    };
    const withRecords = (coveredSourceIds: readonly string[]) => ({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          rumours: 0,
          subscriptionRecords: [{ ...record, coveredSourceIds }],
        },
      },
    });
    expect(() =>
      assertSubscriptions(withRecords(['equipment_dealer', 'farm_lender'])),
    ).not.toThrow();
    expect(() =>
      assertSubscriptions(withRecords(['farm_lender,equipment_dealer'])),
    ).toThrow();
    expect(() =>
      assertSubscriptions(withRecords(['farm_lender', 'farm_lender'])),
    ).toThrow();
  });
});

describe('settlement seams', () => {
  test('predation kills retire book value and post a write-off', async () => {
    let state = registerPredation(baseState(), 'H-001').state;
    const lossesBefore = accountBalanceCents(state.ledger, 'losses');
    let killed = false;
    for (let day = 1; day <= 400 && !killed; day += 1) {
      const boundedDay = Math.min(365, day);
      state = {
        ...state,
        clock: {
          ...state.clock,
          day: boundedDay,
          phase: 'night',
          ticks: (boundedDay - 1) * 4 + 3,
        },
      };
      const beforeHerd = state.livestock.find((item) => item.id === 'H-001');
      if (beforeHerd === undefined) break;
      const killsBefore = (predationFor(beforeHerd)?.events ?? []).filter(
        (event) => event.kind === 'kill',
      ).length;
      state = advancePredationNight(state, 'predation-write-off');
      const afterHerd = state.livestock.find((item) => item.id === 'H-001');
      if (afterHerd === undefined) break;
      const killsAfter = (predationFor(afterHerd)?.events ?? []).filter(
        (event) => event.kind === 'kill',
      ).length;
      if (killsAfter > killsBefore) {
        killed = true;
        expect(afterHerd.valueCents).toBeLessThan(beforeHerd.valueCents);
        expect(accountBalanceCents(state.ledger, 'losses')).toBe(
          lossesBefore + (beforeHerd.valueCents - afterHerd.valueCents),
        );
      }
    }
    expect(killed).toBe(true);
  });

  test('disposal compounding is idempotent per night and compounds across nights', () => {
    const state = baseState();
    const dead: HerdState = {
      id: 'H-COMPOUND',
      speciesId: 'dairy_cow',
      head: 2,
      valueCents: 20_000,
      healthPct: 100,
      movements: [
        { id: 'MV-DEATH', kind: 'death', head: 1, yearIndex: 0, day: 1 },
      ],
    };
    const withDead = { ...state, livestock: [dead] };
    const night = (day: number) => ({
      ...state.clock,
      day,
      phase: 'night' as const,
      ticks: (day - 1) * 4 + 3,
    });
    const first = advanceDisposalCompounding(withDead, night(20), 'seed-1');
    expect(first.finance.cashCents).toBeLessThan(withDead.finance.cashCents);
    expect(
      first.extendedSystems?.disposalCompoundedMovementIds ?? [],
    ).toContain('DISP-H-COMPOUND-MV-DEATH');
    const replay = advanceDisposalCompounding(first, night(20), 'seed-1');
    expect(replay).toBe(first);
    const second = advanceDisposalCompounding(first, night(21), 'seed-1');
    expect(second.finance.cashCents).toBeLessThan(first.finance.cashCents);
  });

  test('drying refuses to evict live batches and progress is set-to-value', () => {
    let queue = dryingBatchQueueOf(baseState());
    for (let index = 0; index < 24; index += 1) {
      queue = startDryingBatch(queue, {
        batchId: `DRY-BATCH-LIVE-${index}`,
        lotId: 'LOT',
        startMoisturePct: 20,
        targetMoisturePct: 15,
      }).queue;
    }
    expect(() =>
      startDryingBatch(queue, {
        batchId: 'DRY-BATCH-OVERFLOW',
        lotId: 'LOT',
        startMoisturePct: 20,
        targetMoisturePct: 15,
      }),
    ).toThrow(RangeError);
    const drying = startDryingBatch(dryingBatchQueueOf(baseState()), {
      batchId: 'DRY-BATCH-REPLAY',
      lotId: 'LOT',
      startMoisturePct: 20,
      targetMoisturePct: 15,
    }).queue;
    const progressed = progressDryingBatch(drying, 'DRY-BATCH-REPLAY', 4, 8);
    const replay = progressDryingBatch(progressed, 'DRY-BATCH-REPLAY', 2, 3);
    expect(replay.batches[0]?.hours).toBe(4);
    expect(replay.batches[0]?.fuelUsedL).toBe(8);
  });

  test('drinkable water composes freeze, quality and trough sizing', () => {
    expect(drinkableWaterShare({ tMinC: 10, heated: false })).toBe(1);
    expect(drinkableWaterShare({ tMinC: -20, heated: false })).toBe(0);
    expect(
      drinkableWaterShare({ tMinC: -20, heated: true, qualityScore: 0.5 }),
    ).toBe(0.5);
    expect(
      drinkableWaterShare({
        tMinC: 10,
        heated: false,
        qualityScore: 0.8,
        troughSpaces: 1,
        flowLpm: 1,
        sizing: { adequate: false, requiredSpaces: 2, requiredFlowLpm: 4 },
      }),
    ).toBeCloseTo(0.2, 6);
  });

  test('reserve report reads the shared drinkable-water share', () => {
    const frozen = reserveQualityReport({
      feedReserveKg: 100,
      feedReserveValueCents: 3_000,
      waterReserveL: 80,
      tMinC: -12,
      dailyFeedKg: 1,
      dailyWaterL: 1,
    });
    expect(frozen.waterQuality).toBe(
      drinkableWaterShare({ tMinC: -12, heated: false }),
    );
    expect(frozen.waterQuality).toBe(0.25);
    const sized = reserveQualityReport({
      feedReserveKg: 100,
      feedReserveValueCents: 3_000,
      waterReserveL: 80,
      tMinC: 10,
      dailyFeedKg: 1,
      dailyWaterL: 1,
      waterQualityScore: 0.8,
      troughSpaces: 1,
      flowLpm: 1,
      waterSizing: {
        adequate: false,
        requiredSpaces: 2,
        requiredFlowLpm: 4,
      },
    });
    expect(sized.usableWaterL).toBe(16);
  });

  test('the dry-off alert advertises only the eligible pre-dry-off window', () => {
    const state = baseState();
    const dairy: HerdState = {
      id: 'D-DRY',
      speciesId: 'dairy_cow',
      head: 1,
      valueCents: 100_000,
      healthPct: 100,
      lactationDay: 205,
      movements: [],
    };
    const alerts = enterpriseAlerts({ ...state, livestock: [dairy] });
    expect(alerts.some((alert) => alert.id === 'dairy:D-DRY:dry_off')).toBe(
      true,
    );
    const dryDay = enterpriseAlerts({
      ...state,
      livestock: [{ ...dairy, lactationDay: 245 }],
    });
    expect(dryDay.some((alert) => alert.id === 'dairy:D-DRY:dry_off')).toBe(
      false,
    );
    const laterDry = enterpriseAlerts({
      ...state,
      livestock: [{ ...dairy, lactationDay: 260 }],
    });
    expect(laterDry.some((alert) => alert.id === 'dairy:D-DRY:dry_off')).toBe(
      false,
    );
  });
});
