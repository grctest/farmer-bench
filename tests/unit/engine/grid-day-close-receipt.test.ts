import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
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
  GRID_DAY_CLOSE_SAMPLES,
  gridEntryFor,
  resetGridTickStore,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import { QUALITY_CHANNELS } from '../../../src/farmbench/engine/spatial/layers.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

// @lat: [[unit-engine#Engine unit tests#grid-day-close-receipt]]
const catalog = await loadCatalogBundle();
const SEED = 'grid-day-close-receipt-1';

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

function realismState(fieldId: string): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const widthM = 32;
  const lengthM = 32;
  return {
    ...base,
    fields: [
      {
        id: fieldId,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM,
        lengthM,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil: createSoil('loam'),
        cropStand: cornStand(),
        zones: [{ id: 'Z-01', acres: 1, yieldPotentialPct: 100 }],
        gridRef: buildGridRefForField({ fieldId, widthM, lengthM }),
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

describe('Night close receipt', () => {
  test('publishes six channel means and a bounded cell sample', () => {
    const state = realismState('F-RECEIPT');
    runTick(state, tickSystems(), { seed: SEED });
    const entry = gridEntryFor(SEED, 'F-RECEIPT');
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.markAll();
    const night = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    applyGridTickToState(state, SEED, night);
    const receipt = entry.lastDayClose;
    if (receipt === null) throw new Error('no receipt after the Night close');
    expect(receipt.cellsClosed).toBe(entry.field.grid.cells);
    expect(receipt.channels.map((channel) => channel.id)).toEqual([
      ...QUALITY_CHANNELS,
    ]);
    for (const channel of receipt.channels) {
      expect(channel.mean).toBeGreaterThanOrEqual(0);
      expect(channel.mean).toBeLessThanOrEqual(1);
    }
    expect(receipt.thermalFallbackCells).toBeLessThanOrEqual(
      receipt.cellsClosed,
    );
    expect(receipt.sampledCells.length).toBe(GRID_DAY_CLOSE_SAMPLES);
    for (const cell of receipt.sampledCells) {
      expect(Object.keys(cell.channels)).toEqual([...QUALITY_CHANNELS]);
      expect(cell.qDay).toBeGreaterThanOrEqual(0);
      expect(cell.qDay).toBeLessThanOrEqual(1);
    }
  });

  test('zero-GDD day closes through the unweighted thermal fallback', () => {
    const base = realismState('F-ZERO-GDD');
    const field = base.fields[0];
    if (field === undefined || field.cropStand === undefined) {
      throw new Error('missing field stand');
    }
    // A base temperature above every cell's mean keeps GDD at zero all day,
    // including the Night slice.
    const state: FarmState = {
      ...base,
      fields: [{ ...field, cropStand: { ...field.cropStand, baseTempC: 100 } }],
    };
    runTick(state, tickSystems(), { seed: SEED });
    const entry = gridEntryFor(SEED, 'F-ZERO-GDD');
    if (entry === undefined) throw new Error('grid never allocated');
    entry.dirty.markAll();
    const night = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    applyGridTickToState(state, SEED, night);
    const receipt = entry.lastDayClose;
    if (receipt === null) throw new Error('no receipt after the Night close');
    expect(receipt.zeroGdd).toBe(true);
    expect(receipt.gddWeight).toBe(0);
    expect(receipt.thermalFallbackCells).toBe(receipt.cellsClosed);
    for (const cell of receipt.sampledCells) {
      expect(cell.thermalFallback).toBe(true);
      expect(cell.channels['thermal']).toBeGreaterThanOrEqual(0);
      expect(cell.channels['thermal']).toBeLessThanOrEqual(1);
      expect(Number.isFinite(cell.qDay)).toBe(true);
    }
  });
});
