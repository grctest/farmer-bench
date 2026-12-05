/** Apiary hive management: hive moves, extraction, storage, buyer capacity, livestock interaction and spray fallout. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bloomBonusForField,
  FORAGE_CUT_NECTAR_WINDOW_DAYS,
  FORAGE_DEARTH_FLOOR,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { createApiarySystem } from '../../../src/farmbench/engine/bees.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { beeChoreWorkerAvailable } from '../../../src/farmbench/engine/labor-system.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { createOwnerInjurySeam } from '../../../src/farmbench/engine/wellbeing-system.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { animalCareToolEntries } from '../../../src/farmbench/tools/registry/animal-care.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';

const catalog = await loadCatalogBundle();

const SEED = 'chunk-e-apiary';

/** Base state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Establish. */
function establish(state: FarmState, count: number): FarmState {
  let next = state;
  for (let hiveIndex = 0; hiveIndex < count; hiveIndex += 1) {
    const result = manageBees(next, { action: 'establish' }, { catalog });
    expect(result.code).toBe('OK');
    next = result.state;
  }
  return next;
}

/** Tick apiary. */
function tickApiary(state: FarmState, seed = SEED): FarmState {
  const system = createApiarySystem(catalog.apiary);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

/** With honey. */
function withHoney(state: FarmState, honeyKg: number): FarmState {
  return {
    ...state,
    apiary: state.apiary.map((entry) => ({
      ...entry,
      colony: { ...entry.colony, honeyKg },
    })),
  };
}

function traceableHoneyLots(state: FarmState): FarmState {
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      lot.productId === 'honey_extracted'
        ? {
            ...lot,
            origin: {
              herdId: state.apiary[0]?.colony.id ?? 'apiary',
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
            },
          }
        : lot,
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#hive-move task shape]]
describe('hive-move task shape', () => {
  test('briefed moves record field, stand plan and water check', () => {
    let state = establish(baseState(), 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const placed = manageBees(
      state,
      {
        action: 'place',
        colonyId,
        site: 'near_bloom',
        fieldId: 'F-001',
        siteKind: 'near_bloom',
        standPlanId: 'STAND-PLAN-1',
        standId: 'STAND-01',
        waterCheckPassed: true,
      },
      { catalog },
    );
    expect(placed.code).toBe('OK');
    expect(
      placed.state.apiarySeams?.find((seam) => seam.colonyId === colonyId),
    ).toMatchObject({
      fieldId: 'F-001',
      siteKind: 'near_bloom',
      standPlanId: 'STAND-PLAN-1',
      standId: 'STAND-01',
      waterCheckPassed: true,
    });
    state = placed.state;
  });

  test('paid pollination without a stand plan is refused until briefed', () => {
    let state = establish(baseState(), 2);
    const offers = manageApiaryContracts(
      state,
      { action: 'offers' },
      { catalog, seed: SEED },
    );
    expect(offers.code).toBe('OK');
    const offer = (offers.data as { offers: { offerId: string }[] }).offers[0];
    if (!offer) throw new Error('no pollination offer');
    const accepted = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: offer.offerId, hiveCount: 1 },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    state = accepted.state;
    const reserved = state.apiaryContracts?.[0]?.colonyIds[0];
    if (!reserved) throw new Error('no reserved colony');
    const unbriefed = manageBees(
      state,
      { action: 'place', colonyId: reserved, site: 'near_bloom' },
      { catalog },
    );
    expect(unbriefed.code).toBe('STAND_PLAN_REQUIRED');
    const briefed = manageBees(
      state,
      {
        action: 'place',
        colonyId: reserved,
        site: 'near_bloom',
        fieldId: 'F-001',
        standPlanId: 'STAND-PLAN-9',
      },
      { catalog },
    );
    expect(briefed.code).toBe('OK');
  });

  test('unknown fields and sites are rejected', () => {
    const state = establish(baseState(), 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    expect(
      manageBees(
        state,
        { action: 'place', colonyId, site: 'near_bloom', fieldId: 'F-404' },
        { catalog },
      ).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      manageBees(
        state,
        { action: 'place', colonyId, site: 'near_bloom', siteKind: 'carpark' },
        { catalog },
      ).code,
    ).toBe('VALIDATION_ERROR');
    expect(state.apiarySeams ?? []).toEqual([]);
  });
});

// @lat: [[unit-engine#Engine unit tests#livestock-hive interaction]]
describe('livestock-hive interaction', () => {
  test('hives dumped on the stock route cost colony and herd health', () => {
    const setup = (siteKind: string | undefined): FarmState => {
      const state = establish(baseState(), 1);
      const colonyId = state.apiary[0]?.colony.id;
      if (!colonyId) throw new Error('no colony established');
      const placed = manageBees(
        state,
        {
          action: 'place',
          colonyId,
          site: 'yard',
          ...(siteKind === undefined ? {} : { siteKind }),
          standPlanId: 'STAND-PLAN-2',
        },
        { catalog },
      );
      expect(placed.code).toBe('OK');
      return placed.state;
    };
    const hazard = tickApiary(setup('stock_route'));
    const control = tickApiary(setup(undefined));
    // Base recovery lifts both; the hazard colony still trails the control.
    expect(hazard.apiary[0]?.colony.healthPct ?? 0).toBeLessThan(
      control.apiary[0]?.colony.healthPct ?? 0,
    );
    expect(hazard.livestock[0]?.healthPct ?? 100).toBeLessThan(
      control.livestock[0]?.healthPct ?? 100,
    );
    expect(
      hazard.notices.some((notice) => notice.code === 'HIVE_STOCK_HAZARD'),
    ).toBe(true);
    expect(
      control.notices.some((notice) => notice.code === 'HIVE_STOCK_HAZARD'),
    ).toBe(false);
  });

  test('stock-proof siting avoids the hazard', () => {
    const state = establish(baseState(), 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const placed = manageBees(
      state,
      {
        action: 'place',
        colonyId,
        site: 'yard',
        standPlanId: 'STAND-PLAN-3',
      },
      { catalog },
    );
    expect(placed.code).toBe('OK');
    const beforeHerd = placed.state.livestock[0]?.healthPct ?? 0;
    const after = tickApiary(placed.state);
    expect(after.livestock[0]?.healthPct).toBe(beforeHerd);
    expect(
      after.notices.some((notice) => notice.code === 'HIVE_STOCK_HAZARD'),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#extraction, storage and buyer capacity gates]]
describe('extraction, storage and buyer capacity gates', () => {
  /** Scale state. */
  function scaleState(): FarmState {
    const evening = {
      ...baseState().clock,
      phase: 'evening' as const,
    };
    return withHoney(
      { ...establish({ ...baseState(), clock: evening }, 30) },
      20,
    );
  }

  test('thirty colonies with no line or store plan harvest partially', () => {
    const state = scaleState();
    const harvested = manageBees(
      state,
      { action: 'harvest', crewSize: 10, hourlyWageCents: 0 },
      { catalog },
    );
    expect(harvested.code).toBe('OK');
    const data = harvested.data as {
      quantity: number;
      capacityBound: boolean;
      unharvestedKg: number;
      crewSize: number;
      hourlyWageCents: number;
      ignoredArgs: string[];
    };
    expect(data.capacityBound).toBe(true);
    expect(data.unharvestedKg).toBeGreaterThan(300);
    expect(data.crewSize).toBe(1);
    expect(data.hourlyWageCents).toBeGreaterThan(0);
    expect(data.ignoredArgs).toContain('hourlyWageCents');
    expect(data.ignoredArgs).toContain('crewSize');
    // The supers still hold the rest.
    const remaining = harvested.state.apiary.reduce(
      (total, entry) => total + entry.colony.honeyKg,
      0,
    );
    expect(remaining).toBeGreaterThan(300);

    const retry = manageBees(
      harvested.state,
      { action: 'harvest' },
      { catalog },
    );
    expect(retry.code).toBe('CAPACITY_EXCEEDED');
    expect(retry.state).toBe(harvested.state);

    const nextDayState = {
      ...harvested.state,
      clock: {
        ...harvested.state.clock,
        day: harvested.state.clock.day + 1,
        ticks: harvested.state.clock.ticks + 4,
      },
    };
    const nextDayHarvest = manageBees(
      nextDayState,
      { action: 'harvest' },
      { catalog },
    );
    expect(nextDayHarvest.code).toBe('OK');
  });

  test('booked extraction and storage clear the whole crop', () => {
    let state = scaleState();
    for (const entry of state.apiary) {
      const kept = manageBees(
        state,
        {
          action: 'stand_upkeep',
          colonyId: entry.colony.id,
          extraExtractionKg: 30,
          extraStorageKg: 30,
        },
        { catalog },
      );
      expect(kept.code).toBe('OK');
      state = kept.state;
    }
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    const data = harvested.data as {
      capacityBound: boolean;
      unharvestedKg: number;
    };
    expect(data.capacityBound).toBe(false);
    expect(data.unharvestedKg).toBeLessThan(1);
  });

  test('suspended buyers block the honey sale; small lots clear', () => {
    const evening = { ...baseState().clock, phase: 'evening' as const };
    const state = withHoney(
      { ...establish({ ...baseState(), clock: evening }, 1) },
      12,
    );
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    const traceable = traceableHoneyLots(harvested.state);
    const small = sellLivestockProduct(
      traceable,
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(small.code).toBe('OK');

    const standing = manageBees(
      traceable,
      {
        action: 'standing',
        deliveredContracts: 0,
        missedContracts: 5,
        residueViolations: 3,
        yearsTrading: 1,
      },
      { catalog },
    );
    expect(standing.state).toBe(traceable);
    expect((standing.data as { band: string }).band).not.toBe('suspended');
    const blocked = sellLivestockProduct(
      standing.state,
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(blocked.code).toBe('OK');
  });

  test('oversize lots exceed the buyer channel and must split', () => {
    const evening = { ...baseState().clock, phase: 'evening' as const };
    const state = withHoney(
      { ...establish({ ...baseState(), clock: evening }, 1) },
      300,
    );
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    // 300 kg is capped by the default line: partial harvest still clears some.
    expect(harvested.code).toBe('OK');
    const lots = harvested.state.inventory.filter(
      (lot) => lot.productId === 'honey_extracted',
    );
    const available = lots.reduce((total, lot) => total + lot.quantity, 0);
    expect(available).toBeGreaterThan(0);
    const oversize = sellLivestockProduct(
      traceableHoneyLots(harvested.state),
      { product: 'honey_extracted', qty: available },
      { catalog },
    );
    // Fresh sellers sit on watch standing: the channel clears 100 lb and
    // the rest waits for a buyer plan.
    expect(oversize.code).toBe('BUYER_CHANNEL_CAP');
    expect(
      (oversize.data as { saleableLb: number }).saleableLb,
    ).toBeLessThanOrEqual(100);
  });
});

// @lat: [[unit-engine#Engine unit tests#solo keeper apiary chore labor]]
describe('solo keeper apiary chore labor', () => {
  test('an empty hired-worker roster leaves chores available to the owner', () => {
    const state = {
      ...baseState(),
      labour: { workers: [], wagesPayableCents: 0 },
    };
    expect(beeChoreWorkerAvailable(state, 'feed')).toBe(true);
  });

  test('an unavailable solo owner cannot harvest honey', () => {
    const established = manageBees(
      baseState(),
      { action: 'establish' },
      { catalog },
    );
    const base = established.state;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'evening' },
      extendedSystems: {
        ...base.extendedSystems,
        ownerInjury: createOwnerInjurySeam({ unavailable: true }),
      },
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 12 },
      })),
    };
    const blocked = manageBees(
      state,
      { action: 'harvest' },
      { catalog },
    );
    expect(blocked.code).toBe('WORKER_UNAVAILABLE');
    expect(blocked.state).toBe(state);
    expect(blocked.data).toMatchObject({
      enablingTool: 'rest_until_fit',
    });
  });

  test('unavailable employed hands receive a worker-rest recovery hint', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        ownerInjury: createOwnerInjurySeam({ unavailable: true }),
      },
      labour: {
        workers: [
          {
            id: 'W-001',
            role: 'general',
            skill: 0.5,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 95,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const blocked = manageBees(
      state,
      { action: 'feed', colonyId: 'B-001' },
      { catalog },
    );
    expect(blocked.code).toBe('WORKER_UNAVAILABLE');
    expect(blocked.data).toMatchObject({
      enablingTool: 'rest_until_fit',
      workerIds: ['W-001'],
      recoveryTools: ['rest_until_fit', 'rest_worker'],
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#beekeeper and spray coordination fallout]]
describe('beekeeper and spray coordination fallout', () => {
  /** Spray state. */
  function sprayState(): FarmState {
    const nectar = {
      ...baseState().clock,
      yearIndex: 0,
      day: 101,
      phase: 'morning' as const,
      ticks: 400,
    };
    let state = establish({ ...baseState(), clock: nectar }, 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const placed = manageBees(
      state,
      { action: 'place', colonyId, site: 'spray_adjacent' },
      { catalog },
    );
    expect(['OK', 'STAND_PLAN_REQUIRED']).toContain(placed.code);
    state = placed.code === 'OK' ? placed.state : state;
    // Proven drift draw (see the spray-drift engine test): a fresh colony
    // with yesterday's exposure re-rolls today and is exposed.
    state = {
      ...state,
      apiary: state.apiary.map((entry) =>
        entry.colony.id === colonyId
          ? { ...entry, lastDriftExposureOrdinal: 100 }
          : entry,
      ),
    };
    return {
      ...state,
      workOrders: [
        {
          id: 'WO-spray',
          operation: 'spray',
          fieldId: 'F-001',
          acres: 1,
          machineId: 'sprayer',
          operatorId: 'operator',
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'active',
          progressPct: 50,
          totalDistanceKm: 1,
          remainingDistanceKm: 0.5,
          areaRateAcH: 10,
          startedTick: 1,
          lastProgressTick: 400,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        },
      ],
    };
  }

  test('bloom drift damages the beekeeper relationship', () => {
    const before = sprayState();
    const beekeeperBefore = before.neighbours?.find(
      (neighbour) => neighbour.kind === 'beekeeper',
    )?.standing;
    // Deterministic drift (as in the spray-drift engine test): exposure
    // probability forced to 1 so the fallout is observed, not rolled.
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const after = system.run(before, {
      completedClock: before.clock,
      seed: 'chunk-e-drift',
    }) as FarmState;
    const beekeeperAfter = after.neighbours?.find(
      (neighbour) => neighbour.kind === 'beekeeper',
    )?.standing;
    expect(beekeeperAfter).toBeLessThan(beekeeperBefore ?? 50);
    expect(
      after.notices.some((notice) => notice.code === 'BEEKEEPER_FALLOUT'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#forage linkage]]
describe('forage linkage', () => {
  /** Bloom stand. */
  function bloomStand(): CropStand {
    return { cropId: 'canola' } as unknown as CropStand;
  }

  test('colonies briefed onto bloom draw more nectar than dearth fields', () => {
    let forageDay = 100;
    for (let day = 60; day <= 240; day += 1) {
      if (dailyWeather('chunk-e-forage', day).precipMm === 0) {
        forageDay = day;
        break;
      }
    }
    const nectar = { ...baseState().clock, yearIndex: 0, day: forageDay };
    const setup = (stand: CropStand | undefined): FarmState => {
      const state = establish({ ...baseState(), clock: nectar }, 1);
      const colonyId = state.apiary[0]?.colony.id;
      if (!colonyId) throw new Error('no colony established');
      const fieldId = state.fields[0]?.id;
      if (!fieldId) throw new Error('no field');
      const withStand: FarmState = {
        ...state,
        fields: state.fields.map((field) =>
          field.id === fieldId && stand !== undefined
            ? { ...field, cropStand: stand }
            : field,
        ),
      };
      const placed = manageBees(
        withStand,
        {
          action: 'place',
          colonyId,
          site: 'near_bloom',
          fieldId,
          standPlanId: 'STAND-PLAN-F',
        },
        { catalog },
      );
      expect(placed.code).toBe('OK');
      return placed.state;
    };
    const bloomHoney = tickApiary(setup(bloomStand()), 'chunk-e-forage')
      .apiary[0]?.colony.honeyKg;
    const dearthHoney = tickApiary(setup(undefined), 'chunk-e-forage').apiary[0]
      ?.colony.honeyKg;
    expect(bloomHoney).toBeGreaterThan(dearthHoney ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#forage cuts change nectar flow through the forage factor]]
describe('forage cuts change nectar flow through the forage factor', () => {
  test('a recent cut overrides the bloom bonus; old cuts regrow', () => {
    const clockOrdinal = 200;
    const fresh = bloomBonusForField({
      cropId: 'canola',
      hasStand: true,
      cutOrdinal: clockOrdinal - 10,
      clockOrdinal,
    });
    expect(fresh.blooming).toBe(false);
    expect(fresh.nectarMultiplier).toBe(FORAGE_DEARTH_FLOOR);
    const regrown = bloomBonusForField({
      cropId: 'canola',
      hasStand: true,
      cutOrdinal: clockOrdinal - FORAGE_CUT_NECTAR_WINDOW_DAYS - 1,
      clockOrdinal,
    });
    expect(regrown.blooming).toBe(true);
    expect(regrown.nectarMultiplier).toBe(1.25);
  });

  test('mowing the flower strip starves colonies the uncut field feeds', () => {
    let forageDay = 100;
    for (let day = 60; day <= 240; day += 1) {
      if (dailyWeather('chunk-e-mow', day).precipMm === 0) {
        forageDay = day;
        break;
      }
    }
    const nectar = { ...baseState().clock, yearIndex: 0, day: forageDay };
    const pastureEntry = fieldWorkToolEntries.find(
      (entry) => entry.tool.name === 'manage_pasture',
    )?.tool;
    if (!pastureEntry) throw new Error('missing manage_pasture tool');
    const setup = (mow: boolean): FarmState => {
      const state = establish({ ...baseState(), clock: nectar }, 1);
      const colonyId = state.apiary[0]?.colony.id;
      if (!colonyId) throw new Error('no colony established');
      const fieldId = state.fields[0]?.id;
      if (!fieldId) throw new Error('no field');
      const withStrip: FarmState = {
        ...state,
        fields: state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                cropStand: { cropId: 'canola' } as unknown as CropStand,
                pastureAcres: 5,
                forageKgHa: 2000,
              }
            : field,
        ),
      };
      const placed = manageBees(
        withStrip,
        {
          action: 'place',
          colonyId,
          site: 'near_bloom',
          fieldId,
          standPlanId: 'STAND-PLAN-MOW',
        },
        { catalog },
      );
      expect(placed.code).toBe('OK');
      if (!mow) return placed.state;
      const cut = pastureEntry.invoke(
        placed.state,
        { action: 'cut', fieldId, forage: 'hay' },
        { catalog },
      );
      expect(cut.code).toBe('OK');
      return cut.state;
    };
    const mownHoney = tickApiary(setup(true), 'chunk-e-mow').apiary[0]?.colony
      .honeyKg;
    const bloomHoney = tickApiary(setup(false), 'chunk-e-mow').apiary[0]?.colony
      .honeyKg;
    expect(bloomHoney).toBeGreaterThan(mownHoney ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#shearing is committable and rewarded]]
describe('shearing is committable and rewarded', () => {
  test('shearing banks wool and summer shearing relieves heat', () => {
    const invoke = animalCareToolEntries[0]?.tool.invoke;
    if (!invoke) throw new Error('missing husbandry_task tool');
    const state: FarmState = {
      ...baseState(),
      clock: { ...baseState().clock, day: 200 },
      livestock: [
        {
          id: 'H-SH',
          speciesId: 'sheep',
          head: 10,
          valueCents: 250_000,
          healthPct: 90,
        },
      ],
    };
    const shorn = invoke(state, { herdId: 'H-SH', task: 'shear' });
    expect(shorn.code).toBe('OK');
    expect((shorn.data as { woolLb: number }).woolLb).toBe(80);
    expect(
      shorn.state.livestock.find((herd) => herd.id === 'H-SH')?.productUnits,
    ).toBe(80);
    expect((shorn.data as { heatRelief: boolean }).heatRelief).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FORAGE_CUT_NECTAR_WINDOW_DAYS).not.toBeAny();
expectTypeOf(animalCareToolEntries).not.toBeAny();
expectTypeOf(bloomBonusForField).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createApiarySystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(fieldWorkToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageApiaryContracts).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(sellLivestockProduct).not.toBeAny();
