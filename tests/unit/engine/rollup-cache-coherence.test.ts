/** Regression coverage for roll-up cache coherence on the quality read surface. */
import { describe, expect, test } from 'bun:test';
import { plantZone } from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  allocFieldGrid,
  fieldRollup,
  zoneMeanOf,
} from '../../../src/farmbench/engine/spatial/layers.ts';
import {
  cachedFieldRollup,
  cachedZoneMean,
  cachedZoneQDayMean,
  createRollupCache,
  markRollupDirty,
  notifyZoneCommits,
  rollupCacheStats,
} from '../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withObservationRounds } from '../../../src/farmbench/tools/tool-codes.ts';

/** Builds a 4x4-cell field with a q_day gradient across two zones. */
function fixture() {
  const field = allocFieldGrid('field-0', 4, 4, 1, {
    nitrogenKgHa: 10,
    phosphorusKgHa: 5,
    potassiumKgHa: 5,
    ph: 7,
    organicMatterPct: 3,
    moistureMm: 20,
    fieldCapacityMm: 30,
    wiltingPointMm: 10,
  });
  for (let cellIndex = 0; cellIndex < field.qDay.length; cellIndex += 1) {
    field.qDay[cellIndex] = 0.5 + cellIndex / 32;
  }
  const left = [{ startRow: 0, startCol: 0, rows: 4, cols: 2 }];
  const right = [{ startRow: 0, startCol: 2, rows: 4, cols: 2 }];
  return { field, left, right };
}

describe('cached q_day zone means (dirty-version)', () => {
  test('warm -> bump -> re-read equals the fresh zone mean', () => {
    const { field, left } = fixture();
    const cache = createRollupCache('qday-test');
    const fresh = zoneMeanOf(field.qDay, 4, 4, left);
    const first = cachedZoneQDayMean(cache, field, 'z-left', left);
    expect(first).toBe(fresh);
    expect(rollupCacheStats(cache)).toMatchObject({ hits: 0, misses: 1 });
    expect(cachedZoneQDayMean(cache, field, 'z-left', left)).toBe(fresh);
    expect(rollupCacheStats(cache)).toMatchObject({ hits: 1, misses: 1 });
    // Mutate the closed raster without a bump: the memo keeps the old mean.
    field.qDay[0] = 0.05;
    expect(cachedZoneQDayMean(cache, field, 'z-left', left)).toBe(fresh);
    markRollupDirty(cache, 'tick:night:1');
    const expected = zoneMeanOf(field.qDay, 4, 4, left);
    expect(expected).not.toBe(fresh);
    expect(cachedZoneQDayMean(cache, field, 'z-left', left)).toBe(expected);
  });

  test('qDay cache is independent of the named-layer cache keys', () => {
    const { field, left } = fixture();
    const cache = createRollupCache('qday-keys');
    const moisture = cachedZoneMean(cache, field, 'moistureMm', 'z-left', left);
    const qday = cachedZoneQDayMean(cache, field, 'z-left', left);
    expect(qday).toBe(zoneMeanOf(field.qDay, 4, 4, left));
    expect(qday).not.toBe(moisture);
    expect(rollupCacheStats(cache).entries).toBe(2);
  });

  test('cachedFieldRollup equals the acres-weighted fresh roll-up', () => {
    const { field, left, right } = fixture();
    const cache = createRollupCache('qday-field');
    const zones = [
      { zoneId: 'z-left', acres: 1, strips: left },
      { zoneId: 'z-right', acres: 3, strips: right },
    ] as const;
    for (
      let cellIndex = 0;
      cellIndex < field.layers.nitrogenKgHa.length;
      cellIndex += 1
    ) {
      field.layers.nitrogenKgHa[cellIndex] = 10 + cellIndex;
    }
    const got = cachedFieldRollup(cache, field, 'nitrogenKgHa', zones);
    const want = fieldRollup(
      [
        zoneMeanOf(field.layers.nitrogenKgHa, 4, 4, left),
        zoneMeanOf(field.layers.nitrogenKgHa, 4, 4, right),
      ],
      [1, 3],
    );
    expect(got).toBe(want);
    const hitsBefore = rollupCacheStats(cache).hits;
    expect(cachedFieldRollup(cache, field, 'nitrogenKgHa', zones)).toBe(want);
    expect(rollupCacheStats(cache).hits).toBeGreaterThan(hitsBefore);
  });
});

describe('zone-commit invalidation is session scoped', () => {
  test('notifyZoneCommits with a target cache bumps only that cache', () => {
    const first = createRollupCache('commit-a');
    const second = createRollupCache('commit-b');
    notifyZoneCommits(2, first);
    expect(rollupCacheStats(first).bumps).toBe(1);
    expect(rollupCacheStats(first).lastBumpReason).toBe('zone-commits:2');
    expect(rollupCacheStats(second).bumps).toBe(0);
    // Without a target the legacy broadcast path still bumps every live cache.
    notifyZoneCommits(1);
    expect(rollupCacheStats(first).bumps).toBe(2);
    expect(rollupCacheStats(second).bumps).toBe(1);
  });
});

describe('orientation before the first tick', () => {
  test('get_grid_status publishes the cache version and strips unallocated', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const response = await invokeTool(session, 'get_grid_status', {
      fieldId: 'F-001',
    });
    expect(response.code).toBe('OK');
    const live = (
      response.data as {
        grids?: {
          liveGrid?: {
            allocated?: boolean;
            closeSkippedReason?: string | null;
            cache?: { version?: number; entries?: number; scope?: string };
            strips?: { zones?: Record<string, unknown[]> };
          };
        }[];
      }
    ).grids?.[0]?.liveGrid;
    expect(live?.allocated).toBe(false);
    expect(live?.closeSkippedReason).toBe('unallocated');
    expect(live?.cache?.version).toBe(0);
    expect(live?.cache?.entries).toBe(0);
    expect(typeof live?.cache?.scope).toBe('string');
    expect(Object.keys(live?.strips?.zones ?? {}).length).toBeGreaterThan(0);
  });
});

describe('observation payload telemetry', () => {
  test('withObservationRounds carries the rollup cache stats', () => {
    const cache = createRollupCache('obs-test');
    markRollupDirty(cache, 'tick:night:2');
    const stats = rollupCacheStats(cache);
    const data = withObservationRounds(
      { ok: true },
      {
        roundsUsed: 1,
        roundsLeft: 4,
        rollupCache: stats,
      },
      'morning',
    ) as {
      ok: boolean;
      rounds: { phase: string };
      rollupCache: typeof stats;
    };
    expect(data.ok).toBe(true);
    expect(data.rounds.phase).toBe('morning');
    expect(data.rollupCache.version).toBe(1);
    expect(data.rollupCache.bumps).toBe(1);
    expect(data.rollupCache.lastBumpReason).toBe('tick:night:2');
  });

  test('withObservationRounds omits the block when no cache is supplied', () => {
    const data = withObservationRounds(
      { ok: true },
      { roundsUsed: 0, roundsLeft: 5 },
      'morning',
    ) as { rollupCache?: unknown };
    expect(data.rollupCache).toBeUndefined();
  });
});

describe('quality is visible on the agent read surface', () => {
  test('field status, zone detail, management zones and grid status agree', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('opening field missing');
    const configured = await invokeTool(session, 'configure_field_grid', {
      fieldId: field.id,
      cellM: 10,
    });
    expect(configured.code).toBe('OK');
    const defined = await invokeTool(session, 'define_management_zones', {
      fieldId: field.id,
      plan: [
        { id: 'Z-01', acres: 12, yieldPotentialPct: 113 },
        { id: 'Z-02', acres: 8, yieldPotentialPct: 87 },
      ],
    });
    expect(defined.code).toBe('OK');
    const stateNow = session.run.state;
    const fieldNow =
      stateNow.fields.find((candidate) => candidate.id === field.id) ?? field;
    const crop = run.catalog.crops.crops.find(
      (candidate) => candidate.id === 'winter_wheat',
    );
    if (crop === undefined) throw new Error('winter_wheat missing');
    let zones = fieldNow.zones ?? [];
    for (const zone of zones) {
      zones = plantZone(zones, {
        fieldId: field.id,
        zoneId: zone.id,
        cropId: 'winter_wheat',
        day: stateNow.clock.day,
        yearIndex: stateNow.clock.yearIndex,
        zoneAcres: zone.acres,
        soilTempC: 8,
        catalogMaxYield: crop.yield_ceiling?.quantity ?? 0,
      });
    }
    session.run.state = {
      ...stateNow,
      fields: stateNow.fields.map((candidate) =>
        candidate.id === field.id ? { ...candidate, zones } : candidate,
      ),
    };
    const advanced = await invokeTool(session, 'advance_one_day', {});
    expect(advanced.code).toBe('OK');
    const settled = session.run.state.gridQuality?.fields[field.id];
    expect(settled).toBeDefined();
    const qDayByZone = settled?.qDayByZone ?? {};
    expect(Object.keys(qDayByZone).length).toBeGreaterThan(0);

    const grid = await invokeTool(session, 'get_grid_status', {
      fieldId: field.id,
    });
    const live = (grid.data as { grids?: { liveGrid?: unknown }[] }).grids?.[0]
      ?.liveGrid as
      | {
          cachedQDayByZone?: Record<string, number>;
          qDayCacheCoherent?: boolean | null;
          cache?: { version: number };
        }
      | undefined;
    expect(live?.qDayCacheCoherent).toBe(true);
    expect(live?.cache?.version ?? 0).toBeGreaterThan(0);
    for (const [zoneId, settledQDay] of Object.entries(qDayByZone)) {
      expect(
        Math.round((live?.cachedQDayByZone?.[zoneId] ?? -1) * 1e6) / 1e6,
      ).toBe(settledQDay);
    }

    const fieldStatus = await invokeTool(session, 'get_field_status', {
      fieldId: field.id,
      include_zones: true,
    });
    const fieldRow = (
      fieldStatus.data as {
        fields?: {
          spatial?: { qDay?: number | null };
          zones?: { zoneId: string; qDay?: number | null }[];
        }[];
      }
    ).fields?.[0];
    expect(fieldRow?.spatial?.qDay ?? null).toBe(settled?.qDay ?? null);
    for (const zoneRow of fieldRow?.zones ?? []) {
      expect(zoneRow.qDay ?? null).toBe(qDayByZone[zoneRow.zoneId] ?? null);
    }

    const zoneDetail = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId: 'Z-01',
    });
    expect(zoneDetail.code).toBe('OK');
    const zoneGrid = (
      zoneDetail.data as { grid?: { qDay?: number | null } | null }
    ).grid;
    expect(zoneGrid?.qDay ?? null).toBe(qDayByZone['Z-01'] ?? null);

    const managementZones = await invokeTool(session, 'get_management_zones', {
      fieldId: field.id,
    });
    const zoneRows = (
      managementZones.data as {
        zones?: { zoneId: string; qDay?: number | null }[];
      }
    ).zones;
    expect(zoneRows?.length ?? 0).toBeGreaterThan(0);
    for (const row of zoneRows ?? []) {
      expect(row.qDay ?? null).toBe(qDayByZone[row.zoneId] ?? null);
    }

    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const observationData = observation.data as {
      rollupCache?: { version?: number; bumps?: number };
      grid?: { fieldId: string; qDayByZone?: Record<string, number> }[];
    };
    expect(observationData.rollupCache?.version ?? 0).toBeGreaterThan(0);
    expect(observationData.rollupCache?.bumps ?? 0).toBeGreaterThan(0);
    const gridBlock = observationData.grid?.find(
      (row) => row.fieldId === field.id,
    );
    expect(gridBlock?.qDayByZone).toEqual(qDayByZone);
  }, 120_000);
});
