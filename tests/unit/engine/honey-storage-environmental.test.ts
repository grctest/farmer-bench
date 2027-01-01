/** Environmental-readiness regressions for the honey-humidity-storage farmer. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceHoneyStorage,
  apiaryObservationProjection,
  apiaryStorageQuality,
  dryStorageSuitability,
  HONEY_STORAGE_CRYSTALLIZE_C,
  HONEY_STORAGE_WARM_ONSET_C,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { createApiarySystem } from '../../../src/farmbench/engine/bees.ts';
import { hasLedgerOnceKey } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function establish(count: number): FarmState {
  let state = buildStartingState(catalog);
  for (let index = 0; index < count; index += 1) {
    const founded = manageBees(state, { action: 'establish' }, { catalog });
    if (founded.code !== 'OK') throw new Error('establish failed');
    state = founded.state;
  }
  return state;
}

function withHoney(state: FarmState, honeyKg: number): FarmState {
  return {
    ...state,
    apiary: state.apiary.map((entry) => ({
      ...entry,
      colony: { ...entry.colony, honeyKg },
    })),
  };
}

function evening(state: FarmState): FarmState {
  return { ...state, clock: { ...state.clock, phase: 'evening' as const } };
}

function nightTick(state: FarmState): FarmState {
  const system = createApiarySystem(catalog.apiary);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed: 'honey-storage-night',
  }) as FarmState;
}

// @lat: [[unit-engine#Engine unit tests#honey storage environmental readiness]]
describe('honey storage environmental readiness', () => {
  test('warm-storage and cold-crystallization paths are reachable, not dormant', () => {
    const warm = dryStorageSuitability({
      moisturePct: 17.5,
      tempC: HONEY_STORAGE_WARM_ONSET_C + 3,
      humidityPct: 55,
      days: 30,
    });
    expect(warm.issues).toContain('storage too warm');

    let tempC = 15;
    let humidityPct = 55;
    let storageDays = 0;
    let warmDays = 0;
    let coldDays = 0;
    for (let day = 1; day <= 365; day += 1) {
      const wx = dailyWeather('1', day);
      const next = advanceHoneyStorage({
        storageTempC: tempC,
        storageHumidityPct: humidityPct,
        storageDays,
        ambientHumidityPct: wx.relativeHumidityPct ?? 55,
        ambientTempC: wx.tMaxC,
        day,
      });
      tempC = next.tempC;
      humidityPct = next.humidityPct;
      storageDays = next.days;
      if (day >= 60) {
        if (tempC > HONEY_STORAGE_WARM_ONSET_C) warmDays += 1;
        if (tempC < HONEY_STORAGE_CRYSTALLIZE_C) coldDays += 1;
      }
    }
    expect(warmDays).toBeGreaterThan(0);
    expect(coldDays).toBeGreaterThan(0);
    const crystallized = apiaryStorageQuality({
      moisturePct: 17.5,
      tempC: 5,
      humidityPct: 50,
      days: 120,
    });
    expect(crystallized.crystallized).toBe(true);
    expect(crystallized.grade).toBe('B');
  });

  test('grade read surfaces publish the storage-merged effectiveHoneyGrade', () => {
    const base = establish(1);
    const state: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 5 },
        storageTempC: 5,
        storageHumidityPct: 50,
        storageDays: 120,
      })),
    };
    const quality = findTool('get_apiary_quality');
    if (quality === undefined) throw new Error('get_apiary_quality missing');
    const rows = (
      quality.invoke(state, {}, { catalog }).data as {
        colonies: {
          colonyId: string;
          honeyGrade: string;
          effectiveHoneyGrade: string;
          saleGrade: string;
        }[];
      }
    ).colonies;
    expect(rows[0]?.honeyGrade).toBe('A');
    expect(rows[0]?.effectiveHoneyGrade).toBe('B');
    expect(rows[0]?.saleGrade).toBe('B');

    const graded = manageBees(state, { action: 'grade' }, { catalog });
    expect(graded.code).toBe('OK');
    const gradeRows = (
      graded.data as {
        grades: {
          grade: string;
          effectiveHoneyGrade: string;
          saleGrade: string;
        }[];
      }
    ).grades;
    expect(gradeRows[0]?.effectiveHoneyGrade).toBe('B');
    expect(gradeRows[0]?.saleGrade).toBe('B');
    expect(gradeRows[0]?.grade).toBe('B');

    const entry = state.apiary[0];
    if (entry === undefined) throw new Error('missing apiary entry');
    const projection = apiaryObservationProjection(entry, {
      clock: state.clock,
      fields: state.fields,
      apiarySeams: state.apiarySeams ?? [],
    });
    expect(projection.grade).toBe('B');
    expect(projection.honeyGrade.grade).toBe('B');
    expect(projection.honeyGrade.priceMultiplier).toBe(0.9);
  });

  test('humid storage downgrade reaches the observation projection and grade readout', () => {
    const base = establish(1);
    const state: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 5 },
        honeyMoisturePct: 17.5,
        honeyFloralPurityPct: 95,
        storageTempC: 28,
        storageHumidityPct: 85,
        storageDays: 30,
      })),
    };
    const afterNight = nightTick(state);
    const entry = afterNight.apiary[0];
    if (entry === undefined) throw new Error('missing apiary entry');
    expect(entry.honeyGrade).toBe('processing');
    const projection = apiaryObservationProjection(entry, {
      clock: afterNight.clock,
      fields: afterNight.fields,
      apiarySeams: afterNight.apiarySeams ?? [],
    });
    expect(projection.grade).toBe('processing');
    expect(projection.settledGrade).toBe('processing');
    expect(projection.honeyGrade.grade).toBe('processing');
    expect(projection.honeyGrade.priceMultiplier).toBe(0.4);
    const graded = manageBees(afterNight, { action: 'grade' }, { catalog });
    expect(graded.code).toBe('OK');
    const gradeRows = (
      graded.data as {
        grades: { grade: string; effectiveHoneyGrade: string }[];
      }
    ).grades;
    expect(gradeRows[0]).toMatchObject({
      grade: 'processing',
      effectiveHoneyGrade: 'processing',
    });
  });

  test('storage climate control offsets the store and charges weekly upkeep', () => {
    const base = establish(1);
    const state = withHoney(base, 5);
    const switched = manageBees(
      state,
      { action: 'storage', storageClimate: 'cool_dry' },
      { catalog },
    );
    expect(switched.code).toBe('OK');
    expect(switched.data).toMatchObject({
      storageClimateChangedTo: 'cool_dry',
    });
    expect(switched.state.apiary[0]?.honeyStorageClimate).toBe('cool_dry');
    expect(switched.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );

    const ambient = advanceHoneyStorage({
      storageTempC: 15,
      storageHumidityPct: 55,
      storageDays: 0,
      ambientHumidityPct: 75,
      ambientTempC: 34,
      day: 10,
    });
    const cooled = advanceHoneyStorage({
      storageTempC: 15,
      storageHumidityPct: 55,
      storageDays: 0,
      ambientHumidityPct: 75,
      ambientTempC: 34,
      day: 10,
      climateMode: 'cool_dry',
    });
    expect(cooled.tempC).toBeLessThan(ambient.tempC);
    expect(cooled.humidityPct).toBeLessThan(ambient.humidityPct);

    const afterNight = nightTick(switched.state);
    const climateKey = `honey-climate-cost:${afterNight.clock.yearIndex}:${Math.floor((afterNight.clock.day - 1) / 7)}`;
    expect(hasLedgerOnceKey(afterNight.ledger, climateKey)).toBe(true);
  });

  test('weekly carryover cost is compulsory on Night even without calling storage', () => {
    const base = establish(1);
    const state: FarmState = {
      ...base,
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 400 },
        storageDays: 14,
      })),
      apiarySeams: [
        {
          colonyId: base.apiary[0]?.colony.id ?? 'B-001',
          storageCapacityKg: 500,
        },
      ],
    };
    const afterNight = nightTick(state);
    const onceKey = `honey-carryover:${afterNight.clock.yearIndex}:${Math.floor((afterNight.clock.day - 1) / 7)}`;
    expect(hasLedgerOnceKey(afterNight.ledger, onceKey)).toBe(true);
    expect(afterNight.finance.cashCents).toBeLessThan(state.finance.cashCents);
  });

  test('storage action reports per colony and accepts a colony filter', () => {
    const base = establish(2);
    const state = withHoney(base, 3);
    const all = manageBees(state, { action: 'storage' }, { catalog });
    expect(all.code).toBe('OK');
    expect((all.data as { colonies: unknown[] }).colonies).toHaveLength(2);
    const one = manageBees(
      state,
      { action: 'storage', colonyId: base.apiary[0]?.colony.id },
      { catalog },
    );
    expect(one.code).toBe('OK');
    expect((one.data as { colonies: unknown[] }).colonies).toHaveLength(1);
  });

  test('a clean sibling colony harvests and sells while another is held', () => {
    const base = establish(2);
    const cleanId = base.apiary[0]?.colony.id ?? 'B-001';
    const heldId = base.apiary[1]?.colony.id ?? 'B-002';
    const state = evening({
      ...withHoney(base, 5),
      apiary: withHoney(base, 5).apiary.map((entry) =>
        entry.colony.id === heldId
          ? { ...entry, honeyWithdrawalUntilTick: base.clock.ticks + 40 }
          : entry,
      ),
    });
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    expect(harvested.data).toMatchObject({ heldColonies: [heldId] });
    const sold = sellLivestockProduct(
      harvested.state,
      { product: 'honey_extracted', qty: 11 },
      { catalog },
    );
    expect(sold.code).toBe('OK');

    const residue = {
      ...base,
      apiary: base.apiary.map((entry) =>
        entry.colony.id === heldId
          ? {
              ...entry,
              colony: {
                ...entry.colony,
                chemicalResidueViolation: true,
              },
            }
          : entry,
      ),
      inventory: [
        {
          id: 'tainted-lot',
          productId: 'honey_extracted',
          quantity: 3,
          unit: 'lb',
          valueCents: 1_500,
          grade: 'A',
          origin: { apiaryId: heldId, day: 1, yearIndex: 0 },
        },
      ],
    };
    const cleanLot = {
      id: 'clean-lot',
      productId: 'honey_extracted',
      quantity: 3,
      unit: 'lb',
      valueCents: 1_500,
      grade: 'A',
      origin: { apiaryId: cleanId, day: 1, yearIndex: 0 },
    };
    const cleanSale = sellLivestockProduct(
      {
        ...residue,
        inventory: [cleanLot],
      },
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(cleanSale.code).toBe('OK');
    const taintedSale = sellLivestockProduct(
      residue,
      { product: 'honey_extracted', qty: 3 },
      { catalog },
    );
    expect(taintedSale.code).toBe('HONEY_RESIDUE_VIOLATION');
  });

  test('harvest then sell settles without a test-only traceability helper', () => {
    const base = establish(1);
    const state = evening(withHoney(base, 2));
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    const sold = sellLivestockProduct(
      harvested.state,
      { product: 'honey_extracted', qty: 4 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
  });
});
