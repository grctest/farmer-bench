/**
 * Bounded burn summary at the Night close.
 *
 * The receipt is counts per zone from the same `burnFactorsForSoil` curve the
 * cell kernel applies, carried on the settled grid-quality seam. It is never
 * a per-cell array, and an unworked zone with normal soil must stay clean
 * while a burnt zone reports its cells at the floor.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import {
  cropNutrientYieldScale,
  cropPotentialNutrientUptakeKgHa,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  gridEntryFor,
  resetGridTickStore,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#grid-burn-receipt]]
const catalog = await loadCatalogBundle();
const SEED = 'grid-burn-receipt-1';
const FIELD_ID = 'F-BURN-RECEIPT';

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

function realismState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const widthM = 128;
  const lengthM = 64;
  return {
    ...base,
    fields: [
      {
        id: FIELD_ID,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM,
        lengthM,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        cropStand: cornStand(),
        zones: [
          { id: 'Z-01', acres: 0.5, yieldPotentialPct: 100 },
          { id: 'Z-02', acres: 0.5, yieldPotentialPct: 100 },
        ],
        gridRef: buildGridRefForField({ fieldId: FIELD_ID, widthM, lengthM }),
      },
    ],
  };
}

function tickSystems(): Parameters<typeof runTick>[1] {
  return [
    createSchedulerSystem({ resources: DEFAULT_CAPACITY_RESOURCES }),
    createAgronomySystem(10),
  ];
}

beforeEach(() => {
  resetGridTickStore();
});

describe('Night close burn summary', () => {
  test('a burnt half is counted at the floor and the clean half stays clean', () => {
    let state = realismState();
    state = runTick(state, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    const scale = cropNutrientYieldScale({
      cropId: 'corn',
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    });
    const totalN = cropPotentialNutrientUptakeKgHa('corn', 'nitrogen', scale);
    if (totalN === null || totalN <= 0) throw new Error('missing N demand');
    const { rows, cols } = entry.field.grid;
    for (let row = Math.floor(rows / 2); row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        entry.field.layers.nitrogenKgHa[row * cols + col] = 10 * totalN;
      }
    }
    entry.dirty.markAll();
    const night = { ...state.clock, phase: 'night' as const };
    state = applyGridTickToState(state, SEED, night);
    const burn = state.gridQuality?.fields[FIELD_ID]?.burn;
    if (burn === undefined) throw new Error('no burn summary on the seam');
    const burnt = burn.byZone['Z-02'];
    const clean = burn.byZone['Z-01'];
    if (burnt === undefined || clean === undefined) {
      throw new Error('missing zone rows');
    }
    expect(clean.cells).toBeGreaterThan(0);
    expect(burnt.cells).toBeGreaterThan(0);
    expect(burnt.burnedCells).toBe(burnt.cells);
    expect(burnt.floorCells).toBe(burnt.cells);
    expect(burnt.worstFactor).toBeCloseTo(0.3, 6);
    expect(clean.burnedCells).toBe(0);
    expect(clean.floorCells).toBe(0);
    expect(clean.worstFactor).toBe(1);
    expect(burn.cells).toBe(clean.cells + burnt.cells);
    expect(burn.burnedCells).toBe(burnt.burnedCells);
    expect(burn.floorCells).toBe(burnt.floorCells);
    expect(burn.worstFactor).toBe(burnt.worstFactor);
  });

  test('a fallow field publishes no burn summary', () => {
    const base = realismState();
    const fallow: FarmState = {
      ...base,
      fields: base.fields.map((field) => {
        const { cropStand: _stand, ...rest } = field;
        return rest;
      }),
    };
    let state = runTick(fallow, tickSystems(), { seed: SEED }, undefined, {
      allowPartialSystems: true,
    });
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.markAll();
    const night = { ...state.clock, phase: 'night' as const };
    state = applyGridTickToState(state, SEED, night);
    expect(state.gridQuality?.fields[FIELD_ID]?.burn).toBeUndefined();
  });
});
