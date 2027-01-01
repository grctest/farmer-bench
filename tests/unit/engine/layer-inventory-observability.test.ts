/** Regression coverage for the declared layer/quality-channel inventory tool surface. */
// @lat: [[unit-engine#Engine unit tests#layer inventory observability]]
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runSmokeCommand } from '../../../src/farmbench/cli/commands/smoke.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  gridEntryFor,
  gridLiveChecksums,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import { DEFAULT_SENSITIVITIES } from '../../../src/farmbench/engine/spatial/kernels.ts';
import {
  DEFAULT_ADVANCED_LAYERS,
  LAYER_NAMES,
  LAYER_UNITS,
  QUALITY_CHANNELS,
  QUALITY_LAYER,
} from '../../../src/farmbench/engine/spatial/layers.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

interface LayerRow {
  readonly name: string;
  readonly unit: string;
  readonly status: string;
  readonly allocated: boolean;
  readonly mean: number | null;
  readonly min: number | null;
  readonly max: number | null;
}

interface ChannelRow {
  readonly id: string;
  readonly layer: string;
  readonly weight: number;
  readonly runningDayMean: number | null;
}

interface LiveGrid {
  readonly allocated: boolean;
  readonly cellM: number | null;
  readonly layers: readonly LayerRow[];
  readonly qualityChannels: readonly ChannelRow[];
  readonly cellSamples: readonly {
    readonly cellIndex: number;
    readonly layers: Record<string, number>;
  }[];
  readonly cropped: boolean;
  readonly closeSkippedReason: string | null;
  readonly gridQualitySettled: boolean;
  readonly liveChecksum: string | null;
  readonly fieldLiveChecksum: string | null;
  readonly lod: {
    readonly estimateLayers: number;
    readonly namedLayers: number;
    readonly allocatedArrays: number | null;
  };
}

interface GridRow {
  readonly fieldId: string;
  readonly liveGrid: LiveGrid;
  readonly snapshotLayers: readonly {
    readonly snapshotId: number;
    readonly layer: string;
    readonly mean: number | null;
    readonly min: number | null;
    readonly max: number | null;
  }[];
}

async function orientedSession() {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  return session;
}

async function gridRow(
  session: Awaited<ReturnType<typeof createSession>>,
  callId?: string,
): Promise<GridRow> {
  const response = await invokeTool(
    session,
    'get_grid_status',
    { fieldId: 'F-001' },
    callId,
  );
  const data = response.data as { grids?: GridRow[] } | undefined;
  const row = data?.grids?.[0];
  if (row === undefined) throw new Error('get_grid_status returned no row');
  return row;
}

describe('layer inventory observability (F1/F2/F5)', () => {
  test('get_grid_status publishes all 18 layers and 6 channels with status', async () => {
    const session = await orientedSession();
    const before = await gridRow(session);
    expect(before.liveGrid.allocated).toBe(false);
    expect(before.liveGrid.layers).toHaveLength(LAYER_NAMES.length);
    expect(
      before.liveGrid.layers.every((layer) => layer.allocated === false),
    ).toBe(true);
    expect(before.liveGrid.layers.map((layer) => layer.name)).toEqual([
      ...LAYER_NAMES,
    ]);
    expect(before.liveGrid.closeSkippedReason).toBe('unallocated');

    await invokeTool(session, 'configure_field_grid', {
      fieldId: 'F-001',
      cellM: 10,
    });
    for (let phase = 0; phase < 4; phase += 1) {
      await invokeTool(session, 'end_phase');
    }
    const after = await gridRow(session);
    const live = after.liveGrid;
    expect(live.allocated).toBe(true);
    expect(live.layers).toHaveLength(LAYER_NAMES.length);
    for (const layer of live.layers) {
      expect(layer.allocated).toBe(true);
      expect(layer.unit).toBe(LAYER_UNITS[layer.name as 'ph']);
      expect(layer.status).toBe(
        DEFAULT_ADVANCED_LAYERS.includes(layer.name as 'ph')
          ? 'advanced'
          : 'seed-only',
      );
      expect(typeof layer.mean).toBe('number');
      expect(typeof layer.min).toBe('number');
      expect(typeof layer.max).toBe('number');
      expect(layer.min ?? 0).toBeLessThanOrEqual(layer.max ?? 0);
    }
    expect(live.qualityChannels).toHaveLength(QUALITY_CHANNELS.length);
    for (const channel of live.qualityChannels) {
      expect(channel.layer).toBe(QUALITY_LAYER[channel.id as 'water']);
      expect(channel.weight).toBeCloseTo(
        DEFAULT_SENSITIVITIES[channel.id as 'water'] ?? 0,
        12,
      );
    }
    expect(live.lod.estimateLayers).toBe(29);
    expect(live.lod.namedLayers).toBe(24);
    expect(live.lod.allocatedArrays).toBe(29);
    expect(live.cellSamples).toHaveLength(3);
    for (const sample of live.cellSamples) {
      expect(Object.keys(sample.layers)).toHaveLength(LAYER_NAMES.length);
    }
  });

  test('fallow field reports cropped=false and closeSkippedReason=no-live-crop', async () => {
    const session = await orientedSession();
    await invokeTool(session, 'configure_field_grid', {
      fieldId: 'F-001',
      cellM: 10,
    });
    for (let phase = 0; phase < 4; phase += 1) {
      await invokeTool(session, 'end_phase');
    }
    const row = await gridRow(session);
    expect(row.liveGrid.cropped).toBe(false);
    expect(row.liveGrid.closeSkippedReason).toBe('no-live-crop');
    expect(row.liveGrid.gridQualitySettled).toBe(false);
  });
});

describe('per-field checksum attribution (F7)', () => {
  test('fieldLiveChecksum changes when one layer is mutated', async () => {
    const session = await orientedSession();
    await invokeTool(session, 'configure_field_grid', {
      fieldId: 'F-001',
      cellM: 10,
    });
    for (let phase = 0; phase < 4; phase += 1) {
      await invokeTool(session, 'end_phase');
    }
    const before = await gridRow(session);
    const entry = gridEntryFor('1', 'F-001', session.gridWorld);
    if (entry === undefined) throw new Error('grid was not allocated');
    entry.field.layers.nitrogenKgHa[0] =
      (entry.field.layers.nitrogenKgHa[0] ?? 0) + 10;
    const after = await gridRow(session, 'after-mutation');
    expect(after.liveGrid.fieldLiveChecksum).not.toBe(
      before.liveGrid.fieldLiveChecksum,
    );
    expect(after.liveGrid.liveChecksum).not.toBe(before.liveGrid.liveChecksum);
    const digests = gridLiveChecksums(session.gridWorld);
    expect(digests.fields['F-001']).toBe(
      after.liveGrid.fieldLiveChecksum ?? '',
    );
    expect(digests.world).toBe(after.liveGrid.liveChecksum ?? '');
  });
});

describe('persisted snapshot layer values (F9)', () => {
  test('snapshotLayers publish bounded per-layer mean/min/max', async () => {
    const root = mkdtempSync(join(tmpdir(), 'fb-layer-inv-snap-'));
    try {
      const run = await createRun({ seed: '1' });
      const runId = 'layer-inv-snap';
      const store = openRunStore(join(root, 'run.sqlite'), {
        snapshotRetention: 8,
      });
      try {
        store.createRun(
          {
            runId,
            seed: run.seed,
            catalogHash: run.catalogHash,
            createdAt: '2026-01-01T00:00:00.000Z',
            status: 'running',
          },
          run.state,
        );
        const session = createSession(run, undefined, { runId, store });
        await invokeTool(session, 'configure_field_grid', {
          fieldId: 'F-001',
          cellM: 10,
        });
        for (let phase = 0; phase < 4; phase += 1) {
          await invokeTool(session, 'end_phase');
        }
        const row = await gridRow(session);
        expect(row.snapshotLayers).toHaveLength(LAYER_NAMES.length);
        for (const snapshotLayer of row.snapshotLayers) {
          expect(typeof snapshotLayer.mean).toBe('number');
          expect(typeof snapshotLayer.min).toBe('number');
          expect(typeof snapshotLayer.max).toBe('number');
        }
      } finally {
        store.close();
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('smoke --grid (F3)', () => {
  test('allocates the fleet grid and reports the full inventory', async () => {
    const output: string[] = [];
    const errors: string[] = [];
    const exit = await runSmokeCommand(
      ['--grid', '--seed', '1'],
      (text) => output.push(text),
      (text) => errors.push(text),
    );
    expect(errors).toEqual([]);
    expect(exit).toBe(0);
    const parsed = JSON.parse(output[0] ?? '{}') as {
      kind?: string;
      declaredLayerCount?: number;
      allocatedLayerCount?: number;
      qualityChannelCount?: number;
      missingLayers?: string[];
      missingChannels?: string[];
      liveChecksum?: string | null;
    };
    expect(parsed.kind).toBe('grid_inventory_smoke');
    expect(parsed.declaredLayerCount).toBe(LAYER_NAMES.length);
    expect(parsed.allocatedLayerCount).toBe(LAYER_NAMES.length);
    expect(parsed.qualityChannelCount).toBe(QUALITY_CHANNELS.length);
    expect(parsed.missingLayers).toEqual([]);
    expect(parsed.missingChannels).toEqual([]);
    expect(typeof parsed.liveChecksum).toBe('string');
  }, 60_000);
});
