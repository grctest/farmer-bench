/**
 * Zone commits reach the grid rasters.
 *
 * `writeZonePlots` used to update only `zoneSoils`/`sprayDamage`, so the N/P/K,
 * pH/OM and spray-deposit rasters never saw a fertilizer, lime, manure or
 * spray pass. These tests pin the commit -> raster delta: a half-field pass
 * lands (and burns) only the worked strip, a spray loses deposit downwind and
 * accrues phytotoxicity damage, and an untreated control keeps deposit/damage
 * at zero while the untouched zone's q_day is unchanged.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  createGridWorld,
  type GridFieldEntry,
  gridEntryFor,
  gridLiveChecksum,
  queueZoneCommitDelta,
  resetGridTickStore,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#zone-commit-grid-delta]]
const catalog = await loadCatalogBundle();
const SEED = 'zone-commit-grid-delta-1';
const FIELD_ID = 'F-ZCD';
const WIDTH_M = 128;
const LENGTH_M = 64;

function cornStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
    plantingDay: 100,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

function zonedState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  return {
    ...base,
    fields: [
      {
        id: FIELD_ID,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM: WIDTH_M,
        lengthM: LENGTH_M,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        cropStand: cornStand(),
        zones: [
          { id: 'Z-01', acres: 0.5, yieldPotentialPct: 100 },
          { id: 'Z-02', acres: 0.5, yieldPotentialPct: 100 },
        ],
        gridRef: buildGridRefForField({
          fieldId: FIELD_ID,
          widthM: WIDTH_M,
          lengthM: LENGTH_M,
        }),
      },
    ],
    workOrders: [],
  };
}

type ZoneDECommitOrder = Parameters<typeof applyZoneDECommit>[1];

function fertilizeOrder(zoneId: string, rateLbPerAcre: number) {
  return {
    id: `WO-FERT-${zoneId}`,
    operation: 'fertilize',
    fieldId: FIELD_ID,
    acres: 0.5,
    zones: [{ id: zoneId, acres: 0.5 }],
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre,
    },
    status: 'complete',
  } as unknown as ZoneDECommitOrder;
}

function sprayOrder(zoneId: string, rateLPerAcre: number) {
  return {
    id: `WO-SPRAY-${zoneId}`,
    operation: 'spray',
    fieldId: FIELD_ID,
    acres: 0.5,
    zones: [{ id: zoneId, acres: 0.5 }],
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre,
    },
    status: 'complete',
  } as unknown as ZoneDECommitOrder;
}

function requireField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('field missing from state');
  return field;
}

function requireEntry(): GridFieldEntry {
  const entry = gridEntryFor(SEED, FIELD_ID);
  if (entry === undefined) throw new Error('grid never allocated');
  return entry;
}

/** Cell indices of one zone's V1 strip band. */
function zoneCells(
  entry: GridFieldEntry,
  field: FarmState['fields'][number],
  zoneId: string,
): number[] {
  const zones = (field.zones ?? []) as ReadonlyArray<{
    readonly id: string;
    readonly acres: number;
  }>;
  const strips = zoneStripsForField(entry.field, field.acres, zones);
  const cells: number[] = [];
  const cols = entry.field.grid.cols;
  for (const strip of strips[zoneId] ?? []) {
    for (let rowOffset = 0; rowOffset < strip.rows; rowOffset += 1) {
      const rowBase = (strip.startRow + rowOffset) * cols + strip.startCol;
      for (let colOffset = 0; colOffset < strip.cols; colOffset += 1) {
        cells.push(rowBase + colOffset);
      }
    }
  }
  return cells;
}

function meanOver(layer: Float32Array, cells: readonly number[]): number {
  if (cells.length === 0) return 0;
  let sum = 0;
  for (const cell of cells) sum += layer[cell] ?? 0;
  return sum / cells.length;
}

function maxOf(layer: Float32Array): number {
  let max = 0;
  for (const value of layer) max = Math.max(max, value);
  return max;
}

function clockFor(state: FarmState, phase: 'morning' | 'night') {
  return { ...state.clock, phase };
}

beforeEach(() => {
  resetGridTickStore();
});

describe('zone commit raster delta', () => {
  test('a half-field fertilizer pass lifts and burns the worked strip only', () => {
    let state = zonedState();
    const clock = clockFor(state, 'morning');
    state = applyGridTickToState(state, SEED, clock);
    const entry = requireEntry();
    const field = requireField(state);
    const untouchedBefore = meanOver(
      entry.field.layers.nitrogenKgHa,
      zoneCells(entry, field, 'Z-02'),
    );

    state = applyZoneDECommit(
      state,
      fertilizeOrder('Z-01', 1000),
      'Z-01',
      clock,
      catalog.crops,
    );
    state = applyGridTickToState(state, SEED, clock);

    const worked = meanOver(
      entry.field.layers.nitrogenKgHa,
      zoneCells(entry, field, 'Z-01'),
    );
    const untouched = meanOver(
      entry.field.layers.nitrogenKgHa,
      zoneCells(entry, field, 'Z-02'),
    );
    expect(worked).toBeGreaterThan(untouched + 500);
    expect(untouched).toBeLessThan(untouchedBefore + 0.01);
    expect(untouched).toBeGreaterThan(untouchedBefore - 1);
    // Consumed once: a second tick must not re-apply the same commit.
    state = applyGridTickToState(state, SEED, clock);
    expect(
      meanOver(
        entry.field.layers.nitrogenKgHa,
        zoneCells(entry, field, 'Z-01'),
      ),
    ).toBeCloseTo(worked, 0);

    state = applyGridTickToState(state, SEED, clockFor(state, 'night'));
    const burn = state.gridQuality?.fields[FIELD_ID]?.burn;
    if (burn === undefined) throw new Error('no burn summary on the seam');
    expect(burn.byZone['Z-01']?.burnedCells).toBeGreaterThan(0);
    expect(burn.byZone['Z-01']?.worstFactor).toBeLessThan(1);
    expect(burn.byZone['Z-02']?.burnedCells).toBe(0);
    expect(burn.byZone['Z-02']?.worstFactor).toBe(1);
  });

  test('a windy spray deposits less downwind and accrues phytotoxicity damage', () => {
    let state = zonedState();
    const field = requireField(state);
    const profile = fieldWeatherProfileForField(field);
    const windOf = (day: number) =>
      weatherForField({
        seed: SEED,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: 0,
        day,
        fieldId: FIELD_ID,
        profile,
      }).windMs;
    let windyDay = 1;
    for (let day = 2; day <= 60; day += 1) {
      if (windOf(day) > windOf(windyDay)) windyDay = day;
    }
    const localWeather = weatherForField({
      seed: SEED,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: 0,
      day: windyDay,
      fieldId: FIELD_ID,
      profile,
    });
    state = { ...state, clock: { ...state.clock, day: windyDay } };
    const clock = clockFor(state, 'morning');
    state = applyGridTickToState(state, SEED, clock);
    const entry = requireEntry();
    const cells = zoneCells(entry, requireField(state), 'Z-01');
    const half = Math.floor(entry.field.grid.cols / 2);
    const cols = entry.field.grid.cols;
    const west = cells.filter((cell) => cell % cols < half);
    const east = cells.filter((cell) => cell % cols >= half);

    state = applyZoneDECommit(
      state,
      sprayOrder('Z-01', 20),
      'Z-01',
      clock,
      catalog.crops,
    );
    state = applyGridTickToState(state, SEED, clock);

    const westMean = meanOver(entry.field.layers.sprayDeposit, west);
    const eastMean = meanOver(entry.field.layers.sprayDeposit, east);
    expect(westMean).toBeGreaterThan(0);
    expect(eastMean).toBeGreaterThan(0);
    // The wind's east component picks the downwind half (same rule as
    // `cellDelta`); that half keeps less deposit than the upwind half.
    const eastComponent = Math.sin(
      (localWeather.windDirectionDeg * Math.PI) / 180,
    );
    const downwindMean = eastComponent >= 0 ? eastMean : westMean;
    const upwindMean = eastComponent >= 0 ? westMean : eastMean;
    expect(downwindMean).toBeLessThan(upwindMean);
    expect(maxOf(entry.field.layers.sprayDeposit)).toBeLessThan(8);
    expect(maxOf(entry.field.layers.damage01)).toBeGreaterThan(0);
  });

  test('a scoped zone delta never drains into another session world', () => {
    const worldA = createGridWorld();
    const worldB = createGridWorld();
    const controlWorld = createGridWorld();
    let stateA = zonedState();
    let stateB = zonedState();
    let control = zonedState();
    const clock = clockFor(stateA, 'morning');
    stateA = applyGridTickToState(stateA, SEED, clock, { world: worldA });
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    stateA = applyZoneDECommit(
      stateA,
      fertilizeOrder('Z-01', 1000),
      'Z-01',
      clock,
      catalog.crops,
      SEED,
      worldA,
    );
    // Session B's tick must not consume session A's queued raster delta, so it
    // matches a control world that received no commit at all.
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    expect(gridLiveChecksum(worldB)).toBe(gridLiveChecksum(controlWorld));
    // Session A's own tick applies the delta exactly once.
    stateA = applyGridTickToState(stateA, SEED, clock, { world: worldA });
    expect(gridLiveChecksum(worldA)).not.toBe(gridLiveChecksum(controlWorld));
    const entryA = gridEntryFor(SEED, FIELD_ID, worldA);
    if (entryA === undefined) throw new Error('grid never allocated for A');
    const cells = zoneCells(entryA, requireField(stateA), 'Z-01');
    const applied = meanOver(entryA.field.layers.nitrogenKgHa, cells);
    stateA = applyGridTickToState(stateA, SEED, clock, { world: worldA });
    const afterSecondTick = meanOver(entryA.field.layers.nitrogenKgHa, cells);
    // No second helping of the 1000 lb/ac delta on the following tick.
    expect(Math.abs(afterSecondTick - applied)).toBeLessThan(50);
    expect(stateB.fields[0]?.id).toBe(FIELD_ID);
  });

  test('an unscoped pending delta is ignored by a world-scoped tick', () => {
    const worldB = createGridWorld();
    const controlWorld = createGridWorld();
    let stateB = zonedState();
    let control = zonedState();
    const clock = clockFor(stateB, 'morning');
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    queueZoneCommitDelta({
      fieldId: FIELD_ID,
      zoneId: 'Z-01',
      nitrogenKgHa: 1000,
    });
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    expect(gridLiveChecksum(worldB)).toBe(gridLiveChecksum(controlWorld));
  });

  test('resetGridTickStore(world) keeps other worlds pending zone deltas', () => {
    const worldA = createGridWorld();
    const worldB = createGridWorld();
    const controlWorld = createGridWorld();
    let stateB = zonedState();
    let control = zonedState();
    const clock = clockFor(stateB, 'morning');
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    queueZoneCommitDelta(
      { fieldId: FIELD_ID, zoneId: 'Z-01', nitrogenKgHa: 500 },
      worldB,
    );
    resetGridTickStore(worldA);
    stateB = applyGridTickToState(stateB, SEED, clock, { world: worldB });
    control = applyGridTickToState(control, SEED, clock, {
      world: controlWorld,
    });
    expect(gridLiveChecksum(worldB)).not.toBe(gridLiveChecksum(controlWorld));
  });

  test('an untreated control keeps deposit/damage at zero and the untouched zone q_day unchanged', () => {
    const run = (fertilize: boolean) => {
      resetGridTickStore();
      let state = zonedState();
      const clock = clockFor(state, 'morning');
      state = applyGridTickToState(state, SEED, clock);
      if (fertilize) {
        state = applyZoneDECommit(
          state,
          fertilizeOrder('Z-01', 1000),
          'Z-01',
          clock,
          catalog.crops,
        );
      }
      state = applyGridTickToState(state, SEED, clock);
      const entry = requireEntry();
      const depositMax = maxOf(entry.field.layers.sprayDeposit);
      const damageMax = maxOf(entry.field.layers.damage01);
      state = applyGridTickToState(state, SEED, clockFor(state, 'night'));
      return { state, depositMax, damageMax };
    };
    const control = run(false);
    const treated = run(true);
    expect(control.depositMax).toBe(0);
    expect(control.damageMax).toBe(0);
    const controlQuality = control.state.gridQuality?.fields[FIELD_ID];
    const treatedQuality = treated.state.gridQuality?.fields[FIELD_ID];
    if (controlQuality === undefined || treatedQuality === undefined) {
      throw new Error('missing grid quality');
    }
    expect(controlQuality.qDayByZone['Z-02']).toBe(
      treatedQuality.qDayByZone['Z-02'],
    );
    expect(controlQuality.qDayByZone['Z-01']).not.toBe(
      treatedQuality.qDayByZone['Z-01'],
    );
  });
});
