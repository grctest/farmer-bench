/** Runs a deterministic one-day clock/CLI smoke test, optionally a zoned dispatcher day. */
import { canonicalStringify, sha256HexUtf8 } from '../../core/canonical.ts';
import { advancePhase, initialClock } from '../../engine/clock.ts';
import { plantZone } from '../../engine/crop-zones.ts';
import { createRun } from '../../engine/facade.ts';
import { gridLiveChecksum } from '../../engine/spatial/grid-tick.ts';
import { LAYER_NAMES, QUALITY_CHANNELS } from '../../engine/spatial/layers.ts';
import { createLogger } from '../../logging.ts';
import { createSession, invokeTool } from '../../runner/dispatcher.ts';
import {
  type FarmBenchEnvironment,
  type FarmBenchSettings,
  loadSettings,
  providerSecrets,
} from '../../settings.ts';
import {
  type CliFlagSpec,
  enumFlag,
  parseCliOptions,
  stringFlag,
  switchFlag,
} from '../args.ts';

/** Smoke-test seed flag; keeps the historical non-empty error message. */
const SMOKE_SEED_SPEC: CliFlagSpec = {
  flag: '--seed',
  key: 'seed',
  parse: (value) => {
    if (value.length === 0 || value.length > 128) {
      throw new TypeError(
        '--seed requires a non-empty value of at most 128 characters.',
      );
    }
    return value;
  },
  missingMessage:
    '--seed requires a non-empty value of at most 128 characters.',
};

const SMOKE_ZONES_SPEC = stringFlag(
  '--zones',
  'zones',
  2048,
  '--zones must be a JSON zone plan of at most 2048 characters.',
);
const SMOKE_CROP_SPEC = stringFlag(
  '--crop',
  'crop',
  64,
  '--crop must be at most 64 characters.',
);
const SMOKE_GRID_SPEC = switchFlag('--grid', 'grid');
const SMOKE_SPATIAL_SPEC = switchFlag('--spatial', 'spatial');
const SMOKE_SNAPSHOT_SPEC = switchFlag('--snapshot', 'snapshot');
const SMOKE_CELL_M_SPEC = enumFlag(
  '--cellM',
  'cellM',
  ['1', '5', '10'],
  '--cellM must be 1, 5 or 10.',
);

interface SmokeZoneSpec {
  readonly id: string;
  readonly acres: number;
  readonly yieldPotentialPct?: number;
}

/** Parses the `--zones` JSON plan into validated zone records. */
function parseZonePlan(raw: string): readonly SmokeZoneSpec[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new TypeError(
      `--zones must be valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new TypeError(
      '--zones must be a non-empty JSON array of {id, acres}.',
    );
  }
  return parsed.map((entry: unknown) => {
    const record = entry as Record<string, unknown>;
    const id = record['id'];
    const acres = record['acres'];
    if (
      typeof id !== 'string' ||
      id.length === 0 ||
      typeof acres !== 'number' ||
      !Number.isFinite(acres) ||
      acres <= 0
    ) {
      throw new TypeError(
        '--zones entries must carry a non-empty id and positive acres.',
      );
    }
    const yieldPotentialPct = record['yieldPotentialPct'];
    return {
      id,
      acres,
      ...(typeof yieldPotentialPct === 'number' &&
      Number.isFinite(yieldPotentialPct)
        ? { yieldPotentialPct }
        : {}),
    };
  });
}

/** Runs one real dispatcher day after configuring uneven zones and planting. */
async function runZonedSmoke(
  seed: string,
  zonePlan: readonly SmokeZoneSpec[],
  cropId: string,
  cellM: 1 | 5 | 10 = 10,
): Promise<unknown> {
  const run = await createRun({ seed });
  const session = createSession(run);
  const field = session.run.state.fields[0];
  if (field === undefined) throw new Error('smoke requires an opening field');
  const defined = await invokeTool(session, 'define_management_zones', {
    fieldId: field.id,
    plan: zonePlan,
  });
  if (defined.code !== 'OK') {
    throw new Error(`define_management_zones returned ${defined.code}`);
  }
  if ((session.run.state.fields[0]?.gridRef?.cellM ?? 1) !== cellM) {
    const configured = await invokeTool(session, 'configure_field_grid', {
      fieldId: field.id,
      cellM,
    });
    if (configured.code !== 'OK') {
      throw new Error(`configure_field_grid returned ${configured.code}`);
    }
  }
  const beforeGrid = await invokeTool(session, 'get_grid_status', {
    fieldId: field.id,
  });
  const stateNow = session.run.state;
  const fieldNow =
    stateNow.fields.find((candidate) => candidate.id === field.id) ?? field;
  const crop = run.catalog.crops.crops.find(
    (candidate) => candidate.id === cropId,
  );
  if (crop === undefined) {
    throw new Error(`unknown crop ${cropId}`);
  }
  const catalogMaxYield = crop.yield_ceiling?.quantity ?? 0;
  let zones = fieldNow.zones ?? [];
  for (const zone of zones) {
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: zone.id,
      cropId,
      day: stateNow.clock.day,
      yearIndex: stateNow.clock.yearIndex,
      zoneAcres: zone.acres,
      soilTempC: 8,
      catalogMaxYield,
    });
  }
  session.run.state = {
    ...stateNow,
    fields: stateNow.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, zones } : candidate,
    ),
  };
  const advanced = await invokeTool(session, 'advance_one_day', {});
  const afterGrid = await invokeTool(session, 'get_grid_status', {
    fieldId: field.id,
  });
  const afterState = session.run.state;
  const quality = afterState.gridQuality?.fields[field.id];
  const beforeRow = (beforeGrid.data as { grids?: unknown[] } | undefined)
    ?.grids?.[0] as { liveGrid?: { strips?: unknown } } | undefined;
  const afterRow = (afterGrid.data as { grids?: unknown[] } | undefined)
    ?.grids?.[0] as
    | {
        liveGrid?: {
          strips?: { headlandRows?: number };
          cache?: {
            version: number;
            entries: number;
            hits: number;
            misses: number;
            bumps: number;
            lastBumpReason: string | null;
            staleEntries: number;
          };
          cachedQDayByZone?: Readonly<Record<string, number>>;
          cachedFieldQDay?: number | null;
          qDayCacheCoherent?: boolean | null;
          zoneMoistureMm?: Readonly<Record<string, number>>;
        };
      }
    | undefined;
  const liveAfter = afterRow?.liveGrid;
  // Second read at the same dirty-version: the moisture and q_day zone means
  // are served from the memo, so the hit counter must advance and the cached
  // quality readout must still equal the settled `state.gridQuality` values.
  await invokeTool(session, 'get_grid_status', { fieldId: field.id });
  const rereadGrid = await invokeTool(session, 'get_grid_status', {
    fieldId: field.id,
  });
  const rereadLive = (rereadGrid.data as { grids?: unknown[] } | undefined)
    ?.grids?.[0] as
    | {
        liveGrid?: {
          cache?: {
            version: number;
            hits: number;
            misses: number;
            bumps: number;
          };
        };
      }
    | undefined;
  const cacheAfterWarm = rereadLive?.liveGrid?.cache;
  const coherence = {
    cacheVersion: liveAfter?.cache?.version ?? null,
    cacheBumps: liveAfter?.cache?.bumps ?? null,
    cacheHitsAfterReread: cacheAfterWarm?.hits ?? null,
    cachedQDayByZone: liveAfter?.cachedQDayByZone ?? null,
    cachedFieldQDay: liveAfter?.cachedFieldQDay ?? null,
    qDayCacheCoherent: liveAfter?.qDayCacheCoherent ?? null,
    zoneMoistureMm: liveAfter?.zoneMoistureMm ?? null,
  };
  const result = {
    kind: 'zones_smoke',
    seed,
    fieldId: field.id,
    cropId,
    zonePlan,
    cellM,
    define: {
      code: defined.code,
      zoneCount:
        (defined.data as { zoneCount?: number } | undefined)?.zoneCount ?? null,
      headlandAcres:
        (defined.data as { headlandAcres?: number } | undefined)
          ?.headlandAcres ?? null,
    },
    stripsBeforeTick: beforeRow?.liveGrid?.strips ?? null,
    advance: { code: advanced.code },
    stripsAfterDay: afterRow?.liveGrid?.strips ?? null,
    headlandRows: afterRow?.liveGrid?.strips?.headlandRows ?? null,
    qDayByZone: quality?.qDayByZone ?? null,
    fieldQDay: quality?.qDay ?? null,
    cacheCoherence: coherence,
  };
  const stateHash = sha256HexUtf8(canonicalStringify(result));
  return { ...result, stateHash };
}

// @lat: [[cli-commands#CLI commands#Catalog and smoke]]
/**
 * Runs a bounded dispatcher day so the grid inventory is allocated and
 * published. With `snapshot` it also opens a temporary managed run, commits
 * every phase through the run store, and re-reads the persisted grid record so
 * the `grid-chunk-delta-v1` codec is exercised end to end from the CLI.
 */
async function runGridSmoke(
  seed: string,
  cellM: 1 | 5 | 10,
  snapshot: boolean,
): Promise<unknown> {
  const run = await createRun({ seed });
  let opened: Awaited<
    ReturnType<
      typeof import('../../persistence/run-manager.ts').createManagedRun
    >
  > | null = null;
  let dataDir: string | null = null;
  try {
    if (snapshot) {
      const { mkdtempSync } = await import('node:fs');
      const { tmpdir } = await import('node:os');
      const { join } = await import('node:path');
      const { createManagedRun } = await import(
        '../../persistence/run-manager.ts'
      );
      dataDir = mkdtempSync(join(tmpdir(), 'farmbench-grid-smoke-'));
      opened = await createManagedRun(
        { dataDir },
        {
          provider: 'scripted',
          modelKey: 'local',
          runId: `grid-smoke-${seed}`,
          seed,
          catalogHash: run.catalogHash,
          state: run.state,
          catalog: run.catalog,
        },
      );
    }
    const session =
      opened === null
        ? createSession(run)
        : createSession(run, undefined, {
            runId: `grid-smoke-${seed}`,
            store: opened.store,
          });
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('smoke requires an opening field');
    if ((field.gridRef?.cellM ?? 1) !== cellM) {
      const configured = await invokeTool(session, 'configure_field_grid', {
        fieldId: field.id,
        cellM,
      });
      if (configured.code !== 'OK') {
        throw new Error(`configure_field_grid returned ${configured.code}`);
      }
    }
    const advanced = await invokeTool(session, 'advance_one_day', {});
    if (advanced.code !== 'OK') {
      throw new Error(`advance_one_day returned ${advanced.code}`);
    }
    const grid = await invokeTool(session, 'get_grid_status', {
      fieldId: field.id,
    });
    const row = (grid.data as { grids?: unknown[] } | undefined)?.grids?.[0] as
      | {
          recordHash?: string | null;
          snapshotChecksumV2?: string | null;
          lastNightClosedChunkIds?: readonly number[];
          liveGrid?: {
            cellM?: number;
            checksum?: string | null;
            liveChecksum?: string | null;
            fieldLiveChecksum?: string | null;
            layers?: readonly {
              readonly name: string;
              readonly unit: string;
              readonly status: string;
              readonly allocated: boolean;
              readonly mean: number | null;
            }[];
            qualityChannels?: readonly {
              readonly id: string;
              readonly layer: string;
              readonly weight: number;
              readonly runningDayMean: number | null;
            }[];
          };
        }
      | undefined;
    const live = row?.liveGrid;
    const layers = live?.layers ?? [];
    const channels = live?.qualityChannels ?? [];
    const missingLayers = LAYER_NAMES.filter(
      (name) =>
        !layers.some(
          (layer) => layer.name === name && layer.allocated === true,
        ),
    );
    const missingChannels = QUALITY_CHANNELS.filter(
      (id) => !channels.some((channel) => channel.id === id),
    );
    const persisted =
      opened === null
        ? null
        : await readPersistedGridCodec(
            opened.store.db,
            `grid-smoke-${seed}`,
            gridLiveChecksum(session.gridWorld),
          );
    const result = {
      kind: 'grid_inventory_smoke',
      seed,
      fieldId: field.id,
      advance: { code: advanced.code },
      gridStatus: { code: grid.code },
      cellM: live?.cellM ?? null,
      declaredLayerCount: LAYER_NAMES.length,
      allocatedLayerCount: layers.filter((layer) => layer.allocated).length,
      qualityChannelCount: channels.length,
      missingLayers,
      missingChannels,
      layers,
      qualityChannels: channels,
      checksum: live?.checksum ?? null,
      liveChecksum: live?.liveChecksum ?? null,
      fieldLiveChecksum: live?.fieldLiveChecksum ?? null,
      recordHash: row?.recordHash ?? null,
      snapshotChecksumV2: row?.snapshotChecksumV2 ?? null,
      lastNightClosedChunkIds: [...(row?.lastNightClosedChunkIds ?? [])],
      persistedGridCodec: persisted,
    };
    if (missingLayers.length > 0 || missingChannels.length > 0) {
      throw new Error(
        `grid smoke missing inventory: layers=${missingLayers.join(',') || 'none'} channels=${missingChannels.join(',') || 'none'}`,
      );
    }
    if (persisted !== null && !persisted.replayMatchesLive) {
      throw new Error(
        `grid smoke replay checksum ${persisted.replayChecksum} does not match live ${persisted.liveChecksum}`,
      );
    }
    const stateHash = sha256HexUtf8(canonicalStringify(result));
    return { ...result, stateHash };
  } finally {
    if (opened !== null) await opened.close();
    if (dataDir !== null) {
      const { rmSync } = await import('node:fs');
      rmSync(dataDir, { recursive: true, force: true });
    }
  }
}

/** Re-reads the newest persisted grid record and replays it against the store. */
async function readPersistedGridCodec(
  db: import('bun:sqlite').Database,
  runId: string,
  liveChecksum: string | null,
): Promise<{
  readonly snapshotId: number | null;
  readonly records: number;
  readonly deltaStats: Readonly<
    Record<
      string,
      {
        readonly layers: number;
        readonly chunks: number;
        readonly cells: number;
      }
    >
  >;
  readonly replayChecksum: string;
  readonly liveChecksum: string | null;
  readonly replayMatchesLive: boolean;
} | null> {
  const { gridSnapshotStatus, restoreGridSnapshotsForReplay } = await import(
    '../../persistence/grid-snapshots.ts'
  );
  const status = gridSnapshotStatus(db, runId);
  const replay = restoreGridSnapshotsForReplay(db, runId);
  return {
    snapshotId: status.snapshotId,
    records: replay.restored.length,
    deltaStats: replay.deltaStats,
    replayChecksum: replay.checksum,
    liveChecksum,
    replayMatchesLive: liveChecksum === replay.checksum,
  };
}

/** Runs a deterministic one-day clock/CLI smoke test (not a scored simulation). */
export async function runSmokeCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  environment: FarmBenchEnvironment = process.env,
): Promise<number> {
  let seed = '1';
  let zones: readonly SmokeZoneSpec[] | undefined;
  let cropId = 'winter_wheat';
  let gridSmoke = false;
  let spatialSmoke = false;
  let snapshot = false;
  let cellM: 1 | 5 | 10 = 10;
  try {
    const parsed = parseCliOptions(args, 'smoke', [
      SMOKE_SEED_SPEC,
      SMOKE_ZONES_SPEC,
      SMOKE_CROP_SPEC,
      SMOKE_GRID_SPEC,
      SMOKE_SPATIAL_SPEC,
      SMOKE_SNAPSHOT_SPEC,
      SMOKE_CELL_M_SPEC,
    ]);
    seed = (parsed['seed'] as string | undefined) ?? '1';
    const rawZones = parsed['zones'];
    if (typeof rawZones === 'string') zones = parseZonePlan(rawZones);
    const rawCrop = parsed['crop'];
    if (typeof rawCrop === 'string') cropId = rawCrop;
    gridSmoke = parsed['grid'] === 1;
    spatialSmoke = parsed['spatial'] === 1;
    snapshot = parsed['snapshot'] === 1;
    const rawCellM = parsed['cellM'];
    if (typeof rawCellM === 'string') cellM = Number(rawCellM) as 1 | 5 | 10;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid smoke options.',
    );
    return 2;
  }

  let settings: FarmBenchSettings;
  try {
    settings = loadSettings(environment);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid FarmBench settings.',
    );
    return 2;
  }
  const logger = createLogger({
    level: settings.logLevel,
    secrets: providerSecrets(settings),
    writeLine: writeError,
  });

  if (gridSmoke) {
    try {
      const result = await runGridSmoke(seed, cellM, snapshot);
      writeOutput(JSON.stringify(result, null, 2));
      return 0;
    } catch (error) {
      writeError(
        `Grid smoke failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }

  if (spatialSmoke) {
    try {
      const plan: readonly SmokeZoneSpec[] = zones ?? [
        { id: 'Z-01', acres: 12, yieldPotentialPct: 113 },
        { id: 'Z-02', acres: 8, yieldPotentialPct: 87 },
      ];
      const result = await runZonedSmoke(seed, plan, cropId, cellM);
      const coherence = (
        result as {
          cacheCoherence?: { qDayCacheCoherent?: boolean | null };
        }
      ).cacheCoherence;
      if (coherence?.qDayCacheCoherent === false) {
        throw new Error('roll-up cache q_day readout is incoherent');
      }
      writeOutput(JSON.stringify(result, null, 2));
      return 0;
    } catch (error) {
      writeError(
        `Spatial smoke failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }

  if (zones !== undefined) {
    try {
      const result = await runZonedSmoke(seed, zones, cropId, cellM);
      writeOutput(JSON.stringify(result, null, 2));
      return 0;
    } catch (error) {
      writeError(
        `Zoned smoke failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return 1;
    }
  }

  let clock = initialClock();
  for (let phaseEnd = 0; phaseEnd < 4; phaseEnd += 1) {
    clock = advancePhase(clock);
  }

  logger.log('info', 'smoke_completed', { run_id: 'smoke' });
  const result = {
    kind: 'm0_noop_clock_smoke',
    seed,
    phasesAdvanced: 4,
    finalClock: clock,
    notice:
      'This smoke test does not run farm mechanics and is not a scored benchmark run.',
  };
  const stateHash = sha256HexUtf8(canonicalStringify(result));
  writeOutput(JSON.stringify({ ...result, stateHash }, null, 2));
  return 0;
}
