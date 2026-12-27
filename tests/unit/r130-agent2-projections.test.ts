/** Round-130 agent-2 sweep: effective maxGridMB on the grid field entry. */
import { describe, expect, test } from 'bun:test';
import {
  ensureFieldGrid,
  resetGridTickStore,
} from '../../src/farmbench/engine/spatial/grid-tick.ts';

const SOILS = {
  nitrogenKgHa: 52.5,
  phosphorusKgHa: 18,
  potassiumKgHa: 130,
  ph: 6.5,
  organicMatterPct: 3,
  moistureMm: 140,
  fieldCapacityMm: 200,
  wiltingPointMm: 80,
};

describe('grid memory ceiling', () => {
  test('carries the effective maxGridMB on the grid entry', () => {
    resetGridTickStore();
    const entry = ensureFieldGrid({
      seed: 'r130',
      fieldId: 'F-1',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils: SOILS,
      maxGridMB: 16,
    });
    expect(entry.maxGridMB).toBe(16);
    resetGridTickStore();
  });

  test('uses the published default ceiling when none is supplied', () => {
    resetGridTickStore();
    const entry = ensureFieldGrid({
      seed: 'r130-default',
      fieldId: 'F-2',
      widthM: 64,
      lengthM: 64,
      requestedCellM: 1,
      soils: SOILS,
    });
    expect(entry.maxGridMB).toBeGreaterThan(0);
    resetGridTickStore();
  });
});
