/** Regression coverage for zone strip geometry observability (F-01..F-04). */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { plantZone } from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { describeFieldZones } from '../../../src/farmbench/engine/field-zones.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyGridTickToState,
  createGridWorld,
  gridEntryFor,
  resetGridTickStore,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'zone-strip-geometry-obs';

/** Deterministic pseudo-random weight list from a numeric seed. */
function weightsFor(zoneCount: number, seed: number): number[] {
  const weights: number[] = [];
  let value = seed % 9973;
  for (let index = 0; index < zoneCount; index += 1) {
    value = (value * 1103515245 + 12345) % 2147483648;
    weights.push(1 + (value % 500) / 100);
  }
  return weights;
}

function stripsOf(
  rows: number,
  cols: number,
  fieldAcres: number,
  zones: readonly { readonly id: string; readonly acres: number }[],
) {
  return zoneStripsForField({ grid: { rows, cols } }, fieldAcres, zones);
}

beforeEach(() => {
  resetGridTickStore();
});

describe('zone strip observability before the first tick (F-01)', () => {
  test('get_grid_status publishes 70/30 strip rows before any tick allocates', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing opening field');
    const defined = await invokeTool(session, 'define_management_zones', {
      fieldId,
      plan: [
        { id: 'Z-01', acres: 28 },
        { id: 'Z-02', acres: 12 },
      ],
    });
    expect(defined.code).toBe('OK');
    const status = await invokeTool(session, 'get_grid_status', { fieldId });
    const row = (status.data as { grids?: unknown[] } | undefined)
      ?.grids?.[0] as
      | {
          liveGrid?: {
            strips?: {
              zones?: Record<string, { rows: number; coveredCells: number }[]>;
              headlandRows?: number;
              headlandAcres?: number;
            };
          };
        }
      | undefined;
    const strips = row?.liveGrid?.strips;
    expect(strips?.zones?.['Z-01']?.[0]?.rows).toBe(566);
    expect(strips?.zones?.['Z-02']?.[0]?.rows).toBe(243);
    expect(strips?.zones?.['Z-02']?.[0]?.coveredCells).toBe(243 * 200);
    expect(strips?.headlandRows).toBe(0);
    expect(strips?.headlandAcres).toBe(0);
  });

  test('headland rows and acres are exposed when zone acres are below field acres', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing opening field');
    const defined = await invokeTool(session, 'define_management_zones', {
      fieldId,
      plan: [
        { id: 'Z-01', acres: 28 },
        { id: 'Z-02', acres: 8 },
      ],
    });
    expect(defined.code).toBe('OK');
    const status = await invokeTool(session, 'get_grid_status', { fieldId });
    const row = (status.data as { grids?: unknown[] } | undefined)
      ?.grids?.[0] as
      | {
          liveGrid?: {
            strips?: {
              zones?: Record<string, { rows: number }[]>;
              headlandRows?: number;
              headlandAcres?: number;
            };
          };
        }
      | undefined;
    expect(row?.liveGrid?.strips?.zones?.['Z-01']?.[0]?.rows).toBe(566);
    expect(row?.liveGrid?.strips?.zones?.['Z-02']?.[0]?.rows).toBe(162);
    expect(row?.liveGrid?.strips?.headlandRows).toBe(81);
    expect(row?.liveGrid?.strips?.headlandAcres).toBe(4);
  });
});

describe('zone strip geometry allocation', () => {
  test('acres map proportionally with largest-remainder rounding', () => {
    const zones = [
      { id: 'Z-01', acres: 28 },
      { id: 'Z-02', acres: 12 },
    ];
    const strips = stripsOf(809, 200, 40, zones);
    expect(strips['Z-01']?.[0]?.rows).toBe(566);
    expect(strips['Z-02']?.[0]?.rows).toBe(243);
    expect(strips['Z-01']?.[0]?.startRow).toBe(0);
    expect(strips['Z-02']?.[0]?.startRow).toBe(566);
  });

  test('the leftover row goes to the largest fraction, not always the last zone', () => {
    const strips = stripsOf(64, 128, 40, [
      { id: 'Z-01', acres: 28 },
      { id: 'Z-02', acres: 8 },
    ]);
    expect(strips['Z-01']?.[0]?.rows).toBe(44);
    expect(strips['Z-02']?.[0]?.rows).toBe(13);
    expect(strips['Z-02']?.[0]?.startRow).toBe(44);
  });

  test('equal acres on an odd row count split deterministically by zone order', () => {
    const strips = stripsOf(809, 200, 40, [
      { id: 'Z-01', acres: 20 },
      { id: 'Z-02', acres: 20 },
    ]);
    expect(strips['Z-01']?.[0]?.rows).toBe(405);
    expect(strips['Z-02']?.[0]?.rows).toBe(404);
  });

  test('zone acres beyond field acres plus tolerance throw RangeError', () => {
    expect(() =>
      stripsOf(64, 64, 40, [
        { id: 'Z-01', acres: 25 },
        { id: 'Z-02', acres: 25 },
      ]),
    ).toThrow(RangeError);
  });

  test('allocation sums to usable rows with no overlap across random plans', () => {
    for (let trial = 0; trial < 12; trial += 1) {
      const zoneCount = 2 + (trial % 5);
      const fieldAcres = 40;
      const rawWeights = weightsFor(zoneCount, trial + 7);
      const weightTotal = rawWeights.reduce((sum, weight) => sum + weight, 0);
      const zones = rawWeights.map((weight, index) => ({
        id: `Z-0${index + 1}`,
        acres: (weight / weightTotal) * (fieldAcres * 0.8),
      }));
      const rows = 37 + trial * 11;
      const strips = stripsOf(rows, 17, fieldAcres, zones);
      const zonedAcres = zones.reduce((sum, zone) => sum + zone.acres, 0);
      const usableRows = Math.min(
        rows,
        Math.floor((rows * zonedAcres) / fieldAcres),
      );
      let totalRows = 0;
      const seen = new Set<number>();
      let overlaps = 0;
      for (const zone of zones) {
        let zoneRows = 0;
        for (const strip of strips[zone.id] ?? []) {
          zoneRows += strip.rows;
          for (
            let row = strip.startRow;
            row < strip.startRow + strip.rows;
            row += 1
          ) {
            if (seen.has(row)) overlaps += 1;
            seen.add(row);
          }
        }
        totalRows += zoneRows;
        const exact = (usableRows * zone.acres) / zonedAcres;
        expect(Math.abs(zoneRows - exact)).toBeLessThanOrEqual(1);
      }
      expect(totalRows).toBe(usableRows);
      expect(overlaps).toBe(0);
    }
  });

  test('a zone with zero rows stays in the map as an empty strip list', () => {
    const strips = stripsOf(809, 200, 40, [
      { id: 'Z-01', acres: 39.99 },
      { id: 'Z-02', acres: 0.01 },
    ]);
    expect(strips['Z-02']).toEqual([]);
    expect(strips['Z-01']?.[0]?.rows).toBe(809);
  });
});

describe('zone index cache and headland helper coherence (F-03, F-04)', () => {
  test('describeFieldZones uses headlandAcres for the unworked remainder', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            { id: 'Z-01', acres: 28, yieldPotentialPct: 100 },
            { id: 'Z-02', acres: 8, yieldPotentialPct: 100 },
          ],
        },
      ],
    };
    const described = describeFieldZones(state, field.id);
    expect(described.fields[0]?.headlandAcres).toBe(4);
  });

  function zonePlantedState(fieldAcres: number, zoneAcres: readonly number[]) {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    let zones: ReturnType<typeof plantZone> = zoneAcres.map((acres, index) => ({
      id: `Z-0${index + 1}`,
      acres,
      yieldPotentialPct: 100,
      soilClass: 'B',
    }));
    for (const zone of zones) {
      zones = plantZone(zones, {
        fieldId: field.id,
        zoneId: zone.id,
        cropId: 'winter_wheat',
        day: 1,
        yearIndex: 0,
        zoneAcres: zone.acres,
        soilTempC: 5,
        catalogMaxYield: 120,
        referencePriceCentsPerUnit: 500,
      });
    }
    return {
      ...base,
      fields: [
        {
          ...field,
          acres: fieldAcres,
          widthM: 64,
          lengthM: 64,
          gridRef: field.gridRef,
          zones,
        },
      ],
    };
  }

  test('zoneIndexCache key includes field acres and grid geometry', () => {
    const world = createGridWorld();
    const clock = {
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      ticks: 3,
    };
    const first = zonePlantedState(40, [28, 12]);
    applyGridTickToState(first, SEED, clock, { world });
    const entry = gridEntryFor(SEED, 'F-001', world);
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.zoneIndexCacheKey).toContain('40|64|64');
    const firstCells = Object.values(entry.zoneIndexCache ?? {}).flat();
    expect(firstCells.length).toBe(64 * 64);

    const second = zonePlantedState(50, [28, 12]);
    applyGridTickToState(second, SEED, clock, { world });
    expect(entry.zoneIndexCacheKey).toContain('50|64|64');
    const secondCells = Object.values(entry.zoneIndexCache ?? {}).flat();
    // zoned acres 40/50 of 64 rows => floor(51.2) = 51 usable rows.
    expect(secondCells.length).toBe(51 * 64);
  });

  test('a zero-row zone is neutral in the live Night close', () => {
    const world = createGridWorld();
    const clock = {
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      ticks: 3,
    };
    const state = zonePlantedState(40, [39.99, 0.01]);
    const next = applyGridTickToState(state, SEED, clock, { world });
    const entry = gridEntryFor(SEED, 'F-001', world);
    if (entry === undefined) throw new Error('grid never allocated');
    expect(entry.zoneIndexCache?.['Z-02']).toEqual([]);
    expect(next.gridQuality?.fields['F-001']?.qDayByZone['Z-02']).toBe(1);
    expect(
      next.gridQuality?.fields['F-001']?.qDayByZone['Z-01'],
    ).toBeGreaterThan(0);
  });
});

describe('reference-year geometry evidence (F-06)', () => {
  test('gridEvidenceSummary records the strip ranges next to qDayByZone', async () => {
    const { gridEvidenceSummary } = await import(
      '../../../scripts/reference-year-common.ts'
    );
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            { id: 'Z-01', acres: 28, yieldPotentialPct: 100 },
            { id: 'Z-02', acres: 12, yieldPotentialPct: 100 },
          ],
        },
      ],
      gridQuality: {
        fields: {
          [field.id]: {
            checksum: 'test-checksum',
            qDay: 0.9,
            qDayByZone: { 'Z-01': 0.9, 'Z-02': 0.9 },
            seasonQDay: 0.9,
            yearIndex: 0,
            day: 365,
          },
        },
      },
    };
    const evidence = gridEvidenceSummary(state as never);
    const fieldEvidence = evidence?.fields[field.id];
    expect(fieldEvidence?.strips?.zones['Z-01']?.[0]?.rows).toBe(566);
    expect(fieldEvidence?.strips?.zones['Z-02']?.[0]?.rows).toBe(243);
    expect(fieldEvidence?.strips?.headlandRows).toBe(0);
    expect(fieldEvidence?.strips?.headlandAcres).toBe(0);
    expect(fieldEvidence?.qDayByZone['Z-01']).toBe(0.9);
  });
});

describe('observation strip geometry', () => {
  test('buildObservation carries per-zone strip ranges before any tick', async () => {
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            { id: 'Z-01', acres: 28, yieldPotentialPct: 100 },
            { id: 'Z-02', acres: 12, yieldPotentialPct: 100 },
          ],
        },
      ],
    };
    const observation = buildObservation(state as never);
    const observed = observation.fields.find((item) => item.id === field.id);
    expect(observed?.grid?.strips?.zones['Z-01']?.[0]?.rows).toBe(566);
    expect(observed?.grid?.strips?.zones['Z-02']?.[0]?.rows).toBe(243);
    expect(observed?.grid?.strips?.headlandRows).toBe(0);
    expect(observed?.grid?.strips?.headlandAcres).toBe(0);
  });
});
