/**
 * Regressions for the sharded-parity audit (06-sharded-parity-farmer):
 * canonical-checksum gating, interleaved notice input, agent observability,
 * float32 digest, multi-shard default and recombination parity.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  ensureFieldGrid,
  gridShardParityForEntry,
  shardParityNoticeForEntry,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import { LAYER_NAMES } from '../../../src/farmbench/engine/spatial/layers.ts';
import { hashF32 } from '../../../src/farmbench/engine/spatial/parallel/kernels.ts';
import {
  DEFAULT_NIGHT_CLOSE_SHARD_COUNT,
  nightCloseShardedInline,
  nightCloseSync,
  verifyNightCloseParity,
} from '../../../src/farmbench/engine/spatial/parallel/pool.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  comparePerformanceProfile,
  type NightCloseParity,
  type PerformanceProfile,
} from '../../../src/farmbench/validity/performance.ts';

const SEED = 'parity-fix-seed';

function fillEntry(fieldId: string): ReturnType<typeof ensureFieldGrid> {
  const entry = ensureFieldGrid({
    seed: SEED,
    fieldId,
    widthM: 63,
    lengthM: 63,
    requestedCellM: 1,
    soils: {
      nitrogenKgHa: 52.5,
      phosphorusKgHa: 18,
      potassiumKgHa: 130,
      ph: 6.5,
      organicMatterPct: 3,
      moistureMm: 140,
      fieldCapacityMm: 200,
      wiltingPointMm: 80,
    },
  });
  let state = 12345;
  const next = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (const raster of Object.values(entry.field.layers)) {
    for (let cell = 0; cell < raster.length; cell += 1)
      raster[cell] = next() * 40;
  }
  return entry;
}

function parityEntry(
  overrides: Partial<NightCloseParity> = {},
): NightCloseParity {
  return {
    shardCount: 2,
    syncValue: 0.8244607013588403,
    shardedValue: 0.8244607013588405,
    bitIdentical: false,
    checksumIdentical: true,
    syncChecksum: 0.824461,
    shardedChecksum: 0.824461,
    syncDigest: '08b8ad11',
    shardedDigest: '08b8ad11',
    workerCounts: { sync: 0, sharded: 2 },
    pass: true,
    ...overrides,
  };
}

function profileWithParities(
  parities: readonly NightCloseParity[],
): PerformanceProfile {
  return {
    schemaVersion: 1,
    generatedAt: '2026-01-01T00:00:00.000Z',
    platform: 'test',
    nodeVersion: 'test',
    warmupSamples: 0,
    timedSamples: 1,
    samples: [
      {
        label: 'grid_night_close',
        p50Ms: 1,
        p95Ms: 1,
        maxMs: 1,
        samplesMs: [1],
        cpuUserMs: 0,
        cpuSystemMs: 0,
        heapDeltaBytes: 0,
        category: 'engine',
        parity: parities[parities.length - 1],
        parities,
      },
    ],
  };
}

describe('canonical-checksum parity gate', () => {
  test('accepts float-association bit differences when the 6dp checksum agrees', () => {
    const parities = [1, 2, 4, 8].map((shardCount) =>
      parityEntry({
        shardCount,
        shardedValue:
          shardCount % 2 === 0 ? 0.8244607013588405 : 0.8244607013588403,
        bitIdentical: shardCount % 2 !== 0,
      }),
    );
    const result = comparePerformanceProfile(profileWithParities(parities));
    expect(
      result.failures.some((line) => line.includes('parity mismatch')),
    ).toBe(false);
  });

  test('rejects a canonical checksum divergence even when flags claim pass', () => {
    const diverged = parityEntry({
      syncValue: 1,
      shardedValue: 1.000002,
      syncChecksum: 1,
      shardedChecksum: 1.000002,
      pass: true,
    });
    const result = comparePerformanceProfile(
      profileWithParities([
        parityEntry({ shardCount: 1 }),
        diverged,
        parityEntry({ shardCount: 4 }),
        parityEntry({ shardCount: 8 }),
      ]),
    );
    expect(
      result.failures.some((line) => line.includes('parity mismatch')),
    ).toBe(true);
  });
});

describe('interleaved parity input and agent surface', () => {
  test('notice and summary use the interleaved 18-layer raster contract', () => {
    const entry = fillEntry('F-PARITY-FIX');
    const summary = gridShardParityForEntry(entry, 'F-PARITY-FIX');
    expect(summary.checksumIdentical).toBe(true);
    expect(summary.bitIdentical).toBe(false);
    expect(summary.syncChecksum).toBe(summary.shardedChecksum);
    const notice = shardParityNoticeForEntry(entry, 'F-PARITY-FIX', {
      day: 1,
      yearIndex: 0,
      phase: 'morning',
    } as never);
    expect(notice.metadata?.['checksumIdentical']).toBe(true);
    expect(notice.metadata?.['syncChecksum']).toBe(summary.syncChecksum);
    expect(notice.message).toContain('reduction parity');
  });

  test('get_shard_parity and get_grid_status expose shardParity', async () => {
    const session = createSession(
      await createRun({
        seed: SEED,
        spatial: { zonesEnabled: true, gridEnabled: true },
      }),
    );
    await invokeTool(session, 'end_phase');
    const parityResult = await invokeTool(session, 'get_shard_parity', {});
    expect(parityResult.code).toBe('OK');
    const rows = (
      parityResult.data as {
        parities: {
          fieldId: string;
          shardParity: { checksumIdentical: boolean; pass: boolean } | null;
        }[];
      }
    ).parities;
    const computed = rows.filter((row) => row.shardParity !== null);
    expect(computed.length).toBeGreaterThan(0);
    for (const row of computed) {
      expect(row.shardParity?.checksumIdentical).toBe(true);
      expect(row.shardParity?.pass).toBe(true);
    }
    const gridStatus = await invokeTool(session, 'get_grid_status', {});
    const gridRows = (
      gridStatus.data as {
        grids: {
          fieldId: string;
          shardParity: { checksumIdentical: boolean } | null;
        }[];
      }
    ).grids;
    expect(
      gridRows.some((row) => row.shardParity?.checksumIdentical === true),
    ).toBe(true);
  });
});

describe('sharded close state and fail-closed notice', () => {
  test('0/1/2/4/8 shard closes keep the live layer state bit-identical', () => {
    const entry = fillEntry('F-STATE-PARITY');
    const layerNames = Object.keys(entry.field.layers);
    const before = layerNames.map((name) =>
      hashF32(
        entry.field.layers[name as keyof typeof entry.field.layers] ??
          new Float32Array(0),
      ),
    );
    const cells = entry.field.grid.cells;
    const layers = LAYER_NAMES.length;
    const raster = new Float32Array(cells * layers);
    for (let layerIndex = 0; layerIndex < layers; layerIndex += 1) {
      const name = LAYER_NAMES[layerIndex];
      if (name === undefined) continue;
      const source = entry.field.layers[name];
      for (let cell = 0; cell < cells; cell += 1) {
        raster[cell * layers + layerIndex] = source[cell] ?? 0;
      }
    }
    const input = {
      rasters: [raster],
      layers,
      herd: new Float64Array(0),
      cellsPerField: cells,
    };
    const reference = nightCloseSync(input);
    for (const shardCount of [1, 2, 4, 8]) {
      const sharded = nightCloseShardedInline({ ...input, shardCount });
      const verified = verifyNightCloseParity({ ...input, shardCount });
      expect(verified.identical).toBe(true);
      expect(verified.bitIdentical).toBe(
        Object.is(reference.value, sharded.value),
      );
    }
    expect(
      layerNames.map((name) =>
        hashF32(
          entry.field.layers[name as keyof typeof entry.field.layers] ??
            new Float32Array(0),
        ),
      ),
    ).toEqual(before);
    expect(hashF32(raster)).toBe(hashF32(raster.slice()));
  });

  test('the live shard-parity notice supports fail-closed mode', () => {
    const entry = fillEntry('F-FAILCLOSED');
    const clock = { day: 1, yearIndex: 0, phase: 'morning' };
    expect(() =>
      shardParityNoticeForEntry(entry, 'F-FAILCLOSED', clock as never, {
        failClosed: true,
      }),
    ).not.toThrow();
    const notice = shardParityNoticeForEntry(
      entry,
      'F-FAILCLOSED',
      clock as never,
    );
    expect(notice.metadata?.['checksumIdentical']).toBe(true);
  });
});

describe('shard default, digest width and helper wiring', () => {
  test('omitting shardCount exercises the multi-shard default', () => {
    expect(DEFAULT_NIGHT_CLOSE_SHARD_COUNT).toBe(4);
    const input = {
      rasters: [Float32Array.from({ length: 256 }, (_v, i) => (i % 13) / 13)],
      layers: 1,
      herd: new Float64Array(0),
      cellsPerField: 256,
    };
    expect(nightCloseShardedInline(input).workers).toBe(4);
    const verified = verifyNightCloseParity(input);
    expect(verified.workers).toBe(4);
    expect(verified.identical).toBe(true);
  });

  test('hashF32 hashes float32 bytes (4 bytes per value)', () => {
    expect(hashF32([1.5])).toBe('9ab9dc58');
    // 1e-16 apart collapses to the same float32 bits.
    expect(hashF32([0.5])).toBe(hashF32([0.5 + 1e-16]));
  });
});
