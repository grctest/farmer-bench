/** Cross-session cache and telemetry isolation regressions. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { lastGridTickStats } from '../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  cachedZoneMean,
  createRollupCache,
  markRollupDirty,
  notifyZoneCommits,
  rollupCacheStats,
  staleZoneMean,
} from '../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import type { RunArchive } from '../../src/farmbench/persistence/archive.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { sessionSpatialTelemetry } from '../../src/farmbench/runner/session-commit.ts';
import {
  restoreSessionMutable,
  snapshotSessionMutable,
} from '../../src/farmbench/runner/session-snapshot.ts';
import { handlerArgSurfaceFor } from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import { compareRunArchives } from '../../src/farmbench/validity/bundles.ts';

// @lat: [[unit#Unit test suite#cross-session cache isolation]]
describe('cross-session cache isolation', () => {
  test('get_grid_status reports the queried session own world tick stats', async () => {
    const first = createSession(
      await createRun({
        seed: 'grid-status-leak-a',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    const second = createSession(
      await createRun({
        seed: 'grid-status-leak-b',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    await invokeTool(first, 'end_phase');
    await invokeTool(second, 'end_phase');
    await invokeTool(first, 'end_phase');
    const fieldId = second.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('session has no field');
    const response = await invokeTool(second, 'get_grid_status', { fieldId });
    expect(response.code).toBe('OK');
    const data = response.data as {
      readonly grids: readonly {
        readonly liveGrid: { readonly lod: { readonly phase: string | null } };
      }[];
    };
    const live = data.grids[0]?.liveGrid;
    if (live === undefined) throw new Error('missing live grid summary');
    const ownPhase = lastGridTickStats(second.gridWorld).find(
      (stat) => stat.fieldId === fieldId,
    )?.phase;
    const otherPhase = lastGridTickStats(first.gridWorld).find(
      (stat) => stat.fieldId === fieldId,
    )?.phase;
    expect(ownPhase).toBe('morning');
    expect(otherPhase).toBe('afternoon');
    expect(live.lod.phase).toBe(ownPhase);
  });

  test('session telemetry lists only its own rollup cache scope', async () => {
    const first = createSession(
      await createRun({
        seed: 'telemetry-scope-a',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    const second = createSession(
      await createRun({
        seed: 'telemetry-scope-b',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    expect(first.gridWorld.rollupCache.scope).not.toBe(
      second.gridWorld.rollupCache.scope,
    );
    const telemetry = sessionSpatialTelemetry(second);
    expect(telemetry.scopes).toHaveLength(1);
    expect(telemetry.scopes[0]?.scope).toBe(second.gridWorld.rollupCache.scope);
  });

  test('get_grid_status publishes world orientation and full cache telemetry before first tick', async () => {
    const session = createSession(
      await createRun({
        seed: 'orientation-preview',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    const response = await invokeTool(session, 'get_grid_status');
    expect(response.code).toBe('OK');
    const data = response.data as {
      readonly grids: readonly {
        readonly liveGrid: Record<string, unknown> | null;
      }[];
    };
    const live = data.grids[0]?.liveGrid;
    expect(live).not.toBeNull();
    expect(live?.['allocated']).toBe(false);
    expect(live?.['seed']).toBe('orientation-preview');
    expect(live?.['worldScope']).toBe(session.gridWorld.rollupCache.scope);
    const cache = live?.['cache'] as Record<string, unknown>;
    expect(cache['scope']).toBe(session.gridWorld.rollupCache.scope);
    expect(typeof cache['version']).toBe('number');
    expect(typeof cache['hits']).toBe('number');
    expect(typeof cache['misses']).toBe('number');
    expect(typeof cache['entries']).toBe('number');
    expect(typeof cache['staleEntries']).toBe('number');
    expect(cache).toHaveProperty('lastBumpReason');
  });

  test('get_grid_status exposes full cache stats and field/stale rollups after a tick', async () => {
    const session = createSession(
      await createRun({
        seed: 'grid-rollup-readout',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    await invokeTool(session, 'end_phase');
    const response = await invokeTool(session, 'get_grid_status');
    expect(response.code).toBe('OK');
    const data = response.data as {
      readonly grids: readonly {
        readonly liveGrid: Record<string, unknown> | null;
      }[];
    };
    const live = data.grids[0]?.liveGrid;
    expect(live).not.toBeNull();
    expect(live?.['allocated']).toBe(true);
    expect(typeof live?.['fieldMoistureMm']).toBe('number');
    const stale = live?.['staleZoneMoistureMm'] as Record<string, unknown>;
    const zoneMeans = live?.['zoneMoistureMm'] as Record<string, unknown>;
    for (const zoneId of Object.keys(zoneMeans)) {
      expect(zoneId in stale).toBe(true);
    }
    const cache = live?.['cache'] as Record<string, unknown>;
    expect(cache['scope']).toBe(session.gridWorld.rollupCache.scope);
    expect(typeof cache['hits']).toBe('number');
    expect(typeof cache['misses']).toBe('number');
    expect(typeof cache['entries']).toBe('number');
    expect(typeof cache['staleEntries']).toBe('number');
    expect(cache).toHaveProperty('lastBumpReason');
  });

  test('handlerArgSurfaceFor returns a fresh set that callers cannot corrupt', () => {
    const first = handlerArgSurfaceFor('plant_crop');
    expect(first.size).toBeGreaterThan(0);
    (first as Set<string>).add('mutatedKey');
    const second = handlerArgSurfaceFor('plant_crop');
    expect(second).not.toBe(first);
    expect(second.has('mutatedKey')).toBe(false);
  });

  test('rolling back a session clears stale rollup generations', async () => {
    const session = createSession(
      await createRun({
        seed: 'rollback-stale-rollup',
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    await invokeTool(session, 'end_phase');
    const entry = [...session.gridWorld.store.values()][0];
    if (entry === undefined) throw new Error('grid never allocated');
    const cache = session.gridWorld.rollupCache;
    const strips = [
      {
        startRow: 0,
        startCol: 0,
        rows: entry.field.grid.rows,
        cols: entry.field.grid.cols,
      },
    ];
    cachedZoneMean(cache, entry.field, 'moistureMm', 'Z-X', strips);
    expect(rollupCacheStats(cache).entries).toBe(1);
    markRollupDirty(cache, 'probe');
    expect(rollupCacheStats(cache).staleEntries).toBe(1);
    const snapshot = snapshotSessionMutable(session);
    restoreSessionMutable(session, snapshot);
    expect(rollupCacheStats(cache).staleEntries).toBe(0);
    expect(
      staleZoneMean(cache, entry.field, 'moistureMm', 'Z-X', strips),
    ).toBeUndefined();
  });

  test('notifyZoneCommits with a target cache does not bump other live caches', () => {
    const target = createRollupCache();
    const other = createRollupCache();
    const beforeTarget = rollupCacheStats(target).bumps;
    const beforeOther = rollupCacheStats(other).bumps;
    notifyZoneCommits(1, target);
    expect(rollupCacheStats(target).bumps).toBe(beforeTarget + 1);
    expect(rollupCacheStats(other).bumps).toBe(beforeOther);
  });

  test('independently seeded archives compare with sorted differences and identical false', () => {
    const entry = (path: string, hash: string) => ({
      path,
      size: 1,
      hash,
    });
    const official: RunArchive = {
      runId: 'seed-1-run',
      entries: [
        entry('z.json', '1'.repeat(64)),
        entry('a.json', '2'.repeat(64)),
      ],
      rootHash: 'r'.repeat(64),
    };
    const candidate: RunArchive = {
      runId: 'seed-2-run',
      entries: [
        entry('a.json', '3'.repeat(64)),
        entry('z.json', '1'.repeat(64)),
        entry('m.json', '4'.repeat(64)),
      ],
      rootHash: 's'.repeat(64),
    };
    const comparison = compareRunArchives(official, candidate);
    expect(comparison.identical).toBe(false);
    expect(comparison.sameRunId).toBe(false);
    expect(comparison.differences.map((difference) => difference.path)).toEqual(
      ['a.json', 'm.json'],
    );
    expect(comparison.differences.map((difference) => difference.kind)).toEqual(
      ['changed', 'added'],
    );
  });
});
