/** Environmental readiness regressions for the manure-storage weather lens. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  MANURE_WINTER_RULES,
  manureSetbackCheck,
  manureSnowCoverCm,
  manureWinterSpreadAssessment,
} from '../../src/farmbench/engine/manure-application.ts';
import {
  advanceManureStorageNight,
  applyFinishedCompost,
  buildCompostPile,
  dailyManureKg,
  manureStorageFor,
  registerManureFacility,
  repairManureFacility,
} from '../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { manureFacilityNavValueCents } from '../../src/farmbench/engine/scoring-nav-helpers.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { fieldSetbackDistancesFromFeatures } from '../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const SEED = 'manure-weather-readiness';
const catalog = await loadCatalogBundle();

function clockOn(day: number, phase: (typeof PHASES)[number] = 'morning') {
  return clockAtTick((0 * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

function herd(
  id: string,
  speciesId: string,
  head: number,
  manureKg: number,
): HerdState {
  return {
    id,
    speciesId,
    head,
    valueCents: 1_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 10_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 0,
    manureKg,
    housing: 'confined',
  };
}

function withHerd(state: FarmState, biome: HerdState): FarmState {
  return { ...state, livestock: [biome] };
}

describe('manure weather readiness', () => {
  test('cold precipitation reaches the calibrated snow-covered band', () => {
    expect(manureSnowCoverCm({ precipMm: 2.5, tMinC: -4 })).toBe(
      MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm,
    );
    expect(manureSnowCoverCm({ precipMm: 0, tMinC: -4 })).toBe(0);
    expect(manureSnowCoverCm({ precipMm: 2.5, tMinC: 4 })).toBe(0);
    const assessment = manureWinterSpreadAssessment({
      cropYearDay: 350,
      nutrientBasis: 'thousand_gallons',
      animalUnitCapacity: 520,
      snowCoverCm: manureSnowCoverCm({ precipMm: 2.5, tMinC: -4 }),
      groundFrozen: false,
    });
    expect(assessment.prohibited).toBe(true);
    expect(assessment.reasons).toContain('snow_covered_ground');
  });

  test('dailyManureKg matches each calibrated species baseline', async () => {
    const base = buildStartingState(catalog);
    for (const [speciesId, perHead] of [
      ['layer', 0.025],
      ['broiler', 0.03],
      ['batch', 0],
      ['swine', 1.5],
      ['swine_nursery', 0.8],
      ['swine_sow', 2.2],
      ['feedlot', 20],
      ['beef_cow_calf', 25],
      ['sheep', 1],
      ['guardian_dog', 0.5],
      ['dairy_cow', 25],
    ] as const) {
      if (perHead === 0) continue;
      const state = withHerd(base, herd('H-TEST', speciesId, 100, 0));
      expect(dailyManureKg(state)).toBe(Math.round(perHead * 100));
    }
  });

  test('the opening field clears the calibrated house setback', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const derived = fieldSetbackDistancesFromFeatures([
      'home_yard',
      'shed',
      'hopper',
    ]);
    expect(derived.distanceToHouseM).toBeGreaterThanOrEqual(90);
    const check = manureSetbackCheck({
      distanceToWaterM: derived.distanceToWaterM,
      distanceToWellM: derived.distanceToWellM,
      distanceToHouseM: derived.distanceToHouseM,
    });
    expect(check.houseOk).toBe(true);
    expect(check.breach).toBe(false);
  });

  test('a drained herd pool keeps the producing feedstock species', async () => {
    const base = buildStartingState(catalog);
    let state = withHerd(base, herd('H-LAYER', 'layer', 60, 2000));
    state = {
      ...state,
      clock: clockOn(100),
    };
    const registered = registerManureFacility(
      state,
      'MF-LAYER',
      'stockpile',
      5000,
    );
    if (!registered.ok) throw new Error('register failed');
    state = advanceManureStorageNight(registered.state, state.clock, SEED);
    const emptied: FarmState = {
      ...state,
      livestock: state.livestock.map((item) => ({ ...item, manureKg: 0 })),
    };
    const piled = buildCompostPile(emptied, 'MF-LAYER', 1000, emptied.clock);
    if (!piled.ok) throw new Error(`pile failed: ${piled.code}`);
    const windrow = manureStorageFor(piled.state)?.windrows[0];
    expect(windrow?.feedstockSpeciesId).toBe('layer');
  });

  test('status publishes alert objects, winter gate and setback state; apply returns full data', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const state = session.run.state;
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: clockOn(360),
        livestock: [herd('H-DAIRY', 'dairy_cow', 100, 5000)],
        fields: state.fields.map((item) => ({
          ...item,
          soil: { ...item.soil, temperatureC: 2 },
          distanceToWaterM: 60,
          distanceToWellM: 60,
          distanceToHouseM: 100,
        })),
      },
    };
    const registered = await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-READY',
      kind: 'pit',
      capacityKg: 13000,
    });
    expect(registered.code).toBe('OK');
    const storage = manureStorageFor(session.run.state);
    if (storage === undefined) throw new Error('missing storage');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          manureStorage: {
            ...storage,
            facilities: storage.facilities.map((facility) => ({
              ...facility,
              levelKg: 5000,
              conditionPct: 50,
            })),
            massLedger: {
              filledKg: 5000,
              appliedKg: 0,
              hauledKg: 0,
              windrowFeedKg: 0,
              clampLossKg: 0,
            },
          },
        },
      },
    };
    const status = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const data = status.data as {
      alerts: {
        id: string;
        message: string;
        severity: string;
        enablingTool: string;
      }[];
      alertIds: string[];
      facilities: { conditionPct: number; registrationCostCents: number }[];
      fields: {
        fieldId: string;
        setbackBreach: boolean;
        winterGate: { day: number };
      }[];
      freight: { kgPerLoad: number; freightCentsPerKm: number };
      winterRules: { snowCovered: { minimumSnowCoverCm: number } };
    };
    expect(status.code).toBe('OK');
    expect(Array.isArray(data.alerts)).toBe(true);
    if (data.alerts.length > 0) {
      expect(typeof data.alerts[0]?.message).toBe('string');
      expect(typeof data.alerts[0]?.id).toBe('string');
    }
    expect(data.alertIds.length).toBe(data.alerts.length);
    expect(data.facilities[0]?.conditionPct).toBe(50);
    expect(data.facilities[0]?.registrationCostCents).toBeGreaterThan(0);
    expect(data.fields[0]?.setbackBreach).toBe(false);
    expect(data.fields[0]?.winterGate.day).toBe(360);
    expect(data.freight.kgPerLoad).toBeGreaterThan(0);
    expect(data.freight.freightCentsPerKm).toBeGreaterThan(0);
    expect(data.winterRules.snowCovered.minimumSnowCoverCm).toBe(10);

    // Direct engine application returns the full settlement detail.
    const current = session.run.state;
    const storageNow = manureStorageFor(current);
    if (storageNow === undefined) throw new Error('missing storage');
    const windrowState: FarmState = {
      ...current,
      extendedSystems: {
        ...current.extendedSystems,
        manureStorage: {
          ...storageNow,
          windrows: [
            {
              id: 'COMPOST-DONE',
              facilityId: 'MF-READY',
              builtYearIndex: 0,
              builtDay: 1,
              feedstockKg: 100,
              turnCount: 3,
              temperatureC: 48,
              cured: true,
              lastTurnDay: 22,
              lastTurnYearIndex: 0,
              feedstockSpeciesId: 'dairy_cow',
              finishedKg: 55,
              lostKg: 45,
              labourHours: 6.5,
            },
          ],
        },
      },
    };
    const applied = applyFinishedCompost(
      windrowState,
      'COMPOST-DONE',
      field.id,
      windrowState.clock,
      SEED,
    );
    if (!applied.ok) throw new Error(`apply failed: ${applied.code}`);
    expect(applied.data.costCents).toBeLessThan(4200 * field.acres);
    expect(applied.data.efficacyFactor).toBeDefined();
    expect(applied.data.nutrients).toBeDefined();
    expect(applied.data.finishedKg).toBe(55);
    expect(applied.data.lostKg).toBe(45);
    expect(Array.isArray(applied.data.warnings)).toBe(true);
    expect(applied.data.setbackBreach).toBe(false);
  });

  test('repair restores condition, posts repairs and lifts NAV back', async () => {
    const base = buildStartingState(catalog);
    let state = withHerd(base, herd('H-LAYER', 'layer', 60, 500));
    state = { ...state, clock: clockOn(100) };
    const registered = registerManureFacility(state, 'MF-REPAIR', 'pit', 10000);
    if (!registered.ok) throw new Error('register failed');
    const storage = manureStorageFor(registered.state);
    if (storage === undefined) throw new Error('missing storage');
    const worn: FarmState = {
      ...registered.state,
      extendedSystems: {
        ...registered.state.extendedSystems,
        manureStorage: {
          ...storage,
          facilities: storage.facilities.map((facility) => ({
            ...facility,
            conditionPct: 60,
          })),
        },
      },
    };
    const cashBefore = worn.finance.cashCents;
    const navBefore = manureFacilityNavValueCents(worn);
    const repaired = repairManureFacility(worn, 'MF-REPAIR', worn.clock);
    if (!repaired.ok) throw new Error(`repair failed: ${repaired.code}`);
    expect(manureStorageFor(repaired.state)?.facilities[0]?.conditionPct).toBe(
      100,
    );
    expect(repaired.data.costCents).toBeGreaterThan(0);
    expect(repaired.state.finance.cashCents).toBe(
      cashBefore - repaired.data.costCents,
    );
    expect(manureFacilityNavValueCents(repaired.state)).toBeGreaterThan(
      navBefore,
    );
  });

  test('sell returns the settled lot id and saleSettled flag', async () => {
    const session = createSession(await createRun({ seed: SEED }));
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: { ...state, clock: clockOn(120) },
    };
    await invokeTool(session, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-SELL',
      kind: 'stockpile',
      capacityKg: 10000,
    });
    const storage = manureStorageFor(session.run.state);
    if (storage === undefined) throw new Error('missing storage');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          manureStorage: {
            ...storage,
            facilities: storage.facilities.map((facility) => ({
              ...facility,
              levelKg: 5000,
            })),
            massLedger: {
              filledKg: 5000,
              appliedKg: 0,
              hauledKg: 0,
              windrowFeedKg: 0,
              clampLossKg: 0,
            },
          },
        },
      },
    };
    const sold = await invokeTool(session, 'manage_manure', {
      action: 'sell',
      facilityId: 'MF-SELL',
      kg: 1000,
      distanceKm: 5,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      lotId?: string;
      saleSettled?: boolean;
      netProceedsCents?: number;
    };
    expect(data.saleSettled).toBe(true);
    expect(data.lotId).toBeDefined();
    expect(data.netProceedsCents).toBeDefined();
  });
});
