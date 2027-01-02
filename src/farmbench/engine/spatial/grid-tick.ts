/**
 * Grid tick wiring: the rasters advance every phase (Night included), Night
 * then closes `q_day` and refreshes the archive checksum, and LOD downgrades
 * always emit a notice. Runs after the scheduler and before livestock; with
 * no grid ref the state returns by reference. There is no standard-ruleset
 * branch: `realism_v1` is the only ruleset, and `gridTickEnabled` is the gate.
 */

import { TICKS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { recordFallbackWarning } from '../../core/fallback-warnings.ts';
import type { SimClock } from '../clock.ts';
import { refinedRotationQualityFactor } from '../crop-quality.ts';
import {
  activeEventSeverity,
  fieldRollupCropId,
  HAIL_EVENT_INTENSITY,
  type ZoneWithCrop,
} from '../crop-zones.ts';
import { isEventActive } from '../events.ts';
import { ZONE_ACRES_TOLERANCE } from '../field-zones.ts';
import {
  cropNitrogenFixationFraction,
  cropNutrientYieldScale,
  cropPotentialNutrientUptakeKgHa,
  cropUptakeShapes,
  nutrientDemandForGddInterval,
} from '../nutrient-demand.ts';
import { pestQuality } from '../pests.ts';
import {
  microclimateGridCouplingEnabledFor,
  reservedRasterKernelsEnabled,
  shardParityCheckEnabledFor,
  strictLODEnforcementEnabledFor,
} from '../run-config.ts';
import { drainageRateMmPerHour } from '../soil.ts';
import {
  burnFactorsForSoil,
  N_BURN_FLOOR,
  PK_BURN_FLOOR,
  qDayRollup,
  SPRAY_DAMAGE_CAP,
  sprayDriftTransport,
} from '../spatial-nutrients-spray-health.ts';
import type { NoticeState } from '../state/record-state.ts';
import type { FarmState } from '../state/types.ts';
import { effectiveDrainageCoefficientMmPerDay } from '../tile-drainage.ts';
import {
  convectiveCellForDay,
  type FieldLocation,
  fieldLocationFromId,
  fieldWeatherProfileForField,
  weatherForField,
} from '../weather.ts';
import { wildlifeFieldFactor } from '../wildlife.ts';
import {
  frostStressFactor,
  hailDamageFactor,
  heatStressFactor,
  WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
  WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
  waterloggingStressFactor,
} from '../yield.ts';
import {
  cellsOfChunk,
  chunkCellRange,
  chunkOfCell,
  createGridRef,
  DirtyChunks,
  type GridRef,
  gridGeometryFor,
  hashCells,
} from './grid.ts';
import {
  type GridSnapshot,
  type RestoreGridOptions,
  restoreGrid,
  snapshotGrid,
} from './io.ts';
import {
  accumulateQualityTick,
  clampQuality,
  closeDayCell,
  DEFAULT_SENSITIVITIES,
  nutrientCellTick,
  qualityChannelMean,
  sprayDepositCell,
  thermalFallbackUsed,
  waterCellTick,
} from './kernels.ts';
import {
  type AllocSoils,
  allocFieldGrid,
  type FieldGrid,
  fieldMean,
  gridMemoryBytes,
  LAYER_NAMES,
  type LayerName,
  QUALITY_CHANNELS,
  seedSoils,
  type ZoneStrip,
} from './layers.ts';
import { checksumScalar, hashF32 } from './parallel/kernels.ts';
import {
  DEFAULT_MAX_GRID_MB,
  decideLOD,
  enforceLOD,
  estimateGridMB,
  type LodDecision,
  lodBriefingWarning,
} from './parallel/lod.ts';
import { nightCloseShardedInline, nightCloseSync } from './parallel/pool.ts';
import {
  createRollupCache,
  globalRollupCache,
  markRollupDirty,
  type RollupCache,
} from './parallel/rollup-cache.ts';
import {
  decodeDelta,
  encodeDelta,
  type GridDelta,
} from './parallel/snapshot-delta.ts';
import {
  advanceReservedKernels,
  RESERVED_EMERGENCE_GDD_REQUIREMENT,
  RESERVED_SEEDBANK_GROWTH_PER_TICK,
  type ReservedCellInput,
} from './reserved-kernels.ts';
import {
  type CellDeltaOptions,
  cellDelta,
  cellWeatherInputs,
  DRIFT_QUALITY_DEBIT,
  hailSwathForDay,
} from './weather-field.ts';

// @lat: [[spatial-realism#Spatial realism#Grid snapshots]]
/** Ticks per crop year (4 phases x 365 days); per-tick demand slice. */
export const GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR;

// @lat: [[spatial-internals#Spatial internals#Level of detail]]
/**
 * Layer count used for the pre-alloc LOD estimate: 18 SoA layers +
 * 6 running-day accumulators + tickWeight/tickWeightThermal/qDay + the two
 * entry-local thermal fallback arrays (`thermalUnweighted`/`thermalCount`).
 * (Bench docs count logical layers differently; the LOD DECISION at the
 * default 256MB cap is 1m either way — only tight caps downgrade.)
 */
export const GRID_ESTIMATE_LAYERS =
  LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2;

/** Notice code for a visible LOD downgrade (briefing warning). */
export const GRID_LOD_NOTICE_CODE = 'GRID_LOD_DOWNGRADE';

export const GRID_SHARD_PARITY_NOTICE_CODE = 'GRID_SHARD_PARITY';

export const GRID_SHARD_PARITY_SHARD_COUNT = 4;

/** Sampled cells in one day-close receipt (never a per-cell dump). */
export const GRID_DAY_CLOSE_SAMPLES = 3;

/** One quality channel's mean across the cells closed at Night. */
export interface GridDayCloseChannel {
  readonly id: string;
  readonly mean: number;
}

/** Bounded min/mean/max of one per-cell weather channel over a zone. */
export interface GridZoneWeatherChannel {
  readonly min: number;
  readonly mean: number;
  readonly max: number;
}

/**
 * Bounded per-zone summary of the four `CellWeatherDelta` channels. Counts and
 * three numbers per channel, never a per-cell array, so an agent can see the
 * spatial weather without a raster dump.
 */
export interface GridZoneWeatherSummary {
  readonly cells: number;
  readonly tempDeltaC: GridZoneWeatherChannel;
  readonly precipFactor: GridZoneWeatherChannel;
  readonly hailSwath01: GridZoneWeatherChannel;
  readonly driftExposure01: GridZoneWeatherChannel;
}

/** Mutable per-zone accumulator behind `GridZoneWeatherSummary`. */
export interface GridZoneWeatherAccumulator {
  cells: number;
  tempDeltaC: { sum: number; min: number; max: number };
  precipFactor: { sum: number; min: number; max: number };
  hailSwath01: { sum: number; min: number; max: number };
  driftExposure01: { sum: number; min: number; max: number };
}

/** One sampled closed cell: index, channel means, quality and fallback flag. */
export interface GridDayCloseCell {
  readonly cellIndex: number;
  readonly qDay: number;
  readonly thermalFallback: boolean;
  readonly channels: Readonly<Record<string, number>>;
}

/**
 * Bounded day-close receipt: per-channel means over the closed cells, how
 * many used the zero-GDD thermal fallback and a few sampled cells. Built
 * from the same kernel means the close itself uses; never per-cell arrays.
 */
export interface GridDayCloseReceipt {
  readonly cellsClosed: number;
  readonly channels: readonly GridDayCloseChannel[];
  /**
   * Per-zone channel means over the cells that zone actually closed on the
   * same Night (zones with no sampled cell are omitted). Bounded: zones x 6
   * numbers, never per-cell arrays.
   */
  readonly channelsByZone?: Readonly<
    Record<string, Readonly<Record<string, number>>>
  >;
  readonly thermalFallbackCells: number;
  /** Total GDD weight the closed cells carried (0 means a zero-GDD day). */
  readonly gddWeight: number;
  readonly zeroGdd: boolean;
  /** Evapotranspiration summed over the cells since the last close. */
  readonly etMm: number;
  /** Applied precipitation summed over the cells since the last close. */
  readonly precipMm: number;
  readonly sampledCells: readonly GridDayCloseCell[];
}

/** Live per-field grid entry (run-scoped; never inside canonical state). */
export interface GridFieldEntry {
  readonly seed: string;
  readonly field: FieldGrid;
  readonly dirty: DirtyChunks;
  readonly cellM: 1 | 5 | 10;
  /** Effective memory ceiling the LOD guard applied when allocating. */
  readonly maxGridMB: number;
  /** The LOD decision that produced this entry's geometry. */
  readonly lodDecision?: LodDecision;
  readonly lodWarning: string | null;
  lodWarned: boolean;
  lastNightClosed: { readonly yearIndex: number; readonly day: number } | null;
  /**
   * Chunk ids the most recent Night close wrote. Night clears the dirty bitset
   * as it closes each chunk, so the persisted Night snapshot has an empty
   * dirty set; this list keeps the day's written chunks observable.
   */
  lastNightClosedChunks: readonly number[];
  /** Receipt from the last Night close; null until the first close. */
  lastDayClose: GridDayCloseReceipt | null;
  checksum: string;
  /**
   * Unweighted thermal sums + sample counts per cell (Night fallback for
   * zero-GDD days — see `accumulateQualityTick`). Entry-local so no frozen
   * `FieldGrid` shape changes; persisted alongside the snapshot record.
   */
  readonly thermalUnweighted: Float32Array;
  readonly thermalCount: Float32Array;
  /** Cached per-zone cell index lists (keyed by zone id:acres signature). */
  zoneIndexCacheKey: string | null;
  zoneIndexCache: Readonly<Record<string, readonly number[]>> | null;
  /** Evapotranspiration summed since the last Night close (diagnostic). */
  waterEtMm: number;
  /** Applied precipitation summed since the last Night close (diagnostic). */
  waterPrecipMm: number;
  /** Per-zone cell-weather accumulators since the last Night close. */
  weatherByZone: Record<string, GridZoneWeatherAccumulator>;
}

/** Per-field tick statistics (tests + bench harness; never persisted). */
export interface GridFieldStats {
  readonly fieldId: string;
  readonly cellM: 1 | 5 | 10;
  readonly lodDegraded: boolean;
  readonly phase: SimClock['phase'];
  readonly dirtyBefore: number;
  readonly dirtyClosed: number;
  /** Sorted dirty chunk ids the tick started from, bounded by the caller. */
  readonly dirtyChunkIds?: readonly number[];
  /** Sorted dirty chunk ids the Night close actually closed. */
  readonly closedChunkIds?: readonly number[];
  readonly chunks: number;
  readonly cells: number;
  readonly qDayByZone: Readonly<Record<string, number>>;
  readonly nutrientQByZone: Readonly<Record<string, number>>;
  readonly fieldQDay: number;
  readonly checksum: string;
  /** Worst and best closed cell qDay per zone (spatial distribution). */
  readonly qDayMinByZone?: Readonly<Record<string, number>>;
  readonly qDayMaxByZone?: Readonly<Record<string, number>>;
  /** Bounded per-zone cell-weather summary from the same close. */
  readonly weatherByZone?: Readonly<Record<string, GridZoneWeatherSummary>>;
  /** Last day the Night close settled `q_day` for this field (null: none yet). */
  readonly lastNightClosed?: GridFieldEntry['lastNightClosed'];
}

/** One zone's burn summary at the Night close (counts only, never cells). */
export interface GridBurnZoneReceipt {
  readonly cells: number;
  readonly burnedCells: number;
  readonly floorCells: number;
  /** Lowest N/P/K burn factor in the zone; 1 means no burn. */
  readonly worstFactor: number;
}

/**
 * Bounded burn summary for one field at the Night close. Counts come from
 * the same `burnFactorsForSoil` curve the cell kernel applies with the same
 * full-season totals, so the summary and the quality settle can never
 * disagree about a threshold. `byZone` is one row per zone, never a per-cell
 * array.
 */
export interface GridBurnReceipt {
  readonly cells: number;
  readonly burnedCells: number;
  readonly floorCells: number;
  readonly worstFactor: number;
  readonly byZone: Readonly<Record<string, GridBurnZoneReceipt>>;
}

/** Closed quality truth for one field, consumed by scoring and settlement. */
export interface GridQualityField {
  readonly qDay: number;
  readonly qDayByZone: Readonly<Record<string, number>>;
  readonly yearIndex: number;
  readonly day: number;
  readonly checksum: string;
  /** Burn summary from the same Night close that settled `qDay`. */
  readonly burn?: GridBurnReceipt;
  /**
   * Running season mean of every closed `qDay` for this field, one sample per
   * Night close. A transient burn that has since recovered still counts at
   * harvest instead of vanishing with the last Night's value.
   */
  readonly seasonQDay?: number;
  /** Running season mean of each zone's closed `qDay`. */
  readonly seasonQDayByZone?: Readonly<Record<string, number>>;
  /** Number of Night closes folded into the season means. */
  readonly seasonDays?: number;
  /** Nutrient channel mean per zone from the last close. */
  readonly nutrientQByZone?: Readonly<Record<string, number>>;
  /** Worst and best closed cell `qDay` per zone (spatial distribution). */
  readonly qDayMinByZone?: Readonly<Record<string, number>>;
  readonly qDayMaxByZone?: Readonly<Record<string, number>>;
  /** Bounded per-zone weather summary from the last close. */
  readonly weatherByZone?: Readonly<Record<string, GridZoneWeatherSummary>>;
}

// @lat: [[state-model#State model#Core and extensions]]
/** Canonical state seam carrying grid quality into scoring/settlement. */
export interface GridQualityState {
  readonly fields: Readonly<Record<string, GridQualityField>>;
}

declare module '../state/types.ts' {
  interface ExtendedFarmSystems {
    readonly gridQuality?: GridQualityState;
  }
}

declare module '../state/record-state.ts' {
  interface NoticeState {
    readonly metadata?: Readonly<Record<string, string | number | boolean>>;
  }
}

// @lat: [[state-model#State model#NAV views]]
/**
 * Grid closes have to reach the canonical scoring path; the diagnostic
 * `lastGridTickStats()` array alone never affects NAV. The seam is only
 * written by grid-enabled runs (never by `standard`).
 */
/**
 * Share of the within-zone spatial severity (worst cell vs zone mean) folded
 * into the harvest factor. Without it a column-varying swath averages out of a
 * full-width zone mean and settles at factor 1, so per-cell weather would
 * never reach yield at all.
 */
export const GRID_SPATIAL_SEVERITY_WEIGHT = 0.5;

/** Worst-cell / mean ratio for a zone (1 when the zone is uniform). */
function zoneSpatialSeverity(
  min: number | undefined,
  zoneQ: number,
  clamp: (value: number) => number,
): number {
  if (min === undefined || !(zoneQ > 0)) return 1;
  return clamp(min / zoneQ);
}

export function gridQualityFactorFor(
  state: FarmState,
  fieldId: string,
  zoneId?: string,
): number {
  const fieldQuality = state.gridQuality?.fields[fieldId];
  if (fieldQuality === undefined) return 1;
  const clamp = (value: number): number =>
    !Number.isFinite(value) ? 1 : Math.max(0, Math.min(1, value));
  const fieldQ = clamp(fieldQuality.qDay);
  if (zoneId === undefined) {
    // The field qDay is a full 6-channel product whose channels already flow
    // into the scalar `cumulativeQuality`; applying it again double-counts
    // them (F04). The field-level residual is 1.
    return 1;
  }
  const zoneQ = clamp(fieldQuality.qDayByZone[zoneId] ?? fieldQ);
  if (fieldQ <= 0) return 1;
  // Apply only the zone's residual relative to the field mean, so a
  // below-average zone takes its heterogeneity penalty while an
  // above-average zone is not credited twice. The within-zone spatial
  // severity keeps a band that crosses every zone from averaging to 1.
  const severity = zoneSpatialSeverity(
    fieldQuality.qDayMinByZone?.[zoneId],
    zoneQ,
    clamp,
  );
  return clamp(
    (zoneQ / fieldQ) *
      (GRID_SPATIAL_SEVERITY_WEIGHT +
        (1 - GRID_SPATIAL_SEVERITY_WEIGHT) * severity),
  );
}

/**
 * Harvest settlement factor for one zone built from the season mean of the
 * closed `qDay` values, not just the last Night. A burned zone stays penalised
 * at harvest even after its soil recovers; the residual shape (zone / field)
 * keeps the same no-double-count invariant as [[gridQualityFactorFor]].
 */
export function gridHarvestQualityFactorFor(
  state: FarmState,
  fieldId: string,
  zoneId?: string,
): number {
  const fieldQuality = state.gridQuality?.fields[fieldId];
  if (fieldQuality === undefined) return 1;
  if (zoneId === undefined) return 1;
  const clamp = (value: number): number =>
    !Number.isFinite(value) ? 1 : Math.max(0, Math.min(1, value));
  const fieldQ = clamp(fieldQuality.seasonQDay ?? fieldQuality.qDay);
  if (fieldQ <= 0) return 1;
  const zoneRows = fieldQuality.seasonQDayByZone ?? fieldQuality.qDayByZone;
  const zoneQ = clamp(zoneRows[zoneId] ?? fieldQ);
  const severity = zoneSpatialSeverity(
    fieldQuality.qDayMinByZone?.[zoneId],
    clamp(fieldQuality.qDayByZone[zoneId] ?? fieldQ),
    clamp,
  );
  return clamp(
    (zoneQ / fieldQ) *
      (GRID_SPATIAL_SEVERITY_WEIGHT +
        (1 - GRID_SPATIAL_SEVERITY_WEIGHT) * severity),
  );
}

/**
 * Live checksum over every raster and accumulator in a world (or the shared
 * default): SoA layers, tick weights, running-day accumulators and `qDay`.
 * Any per-cell divergence changes it; callers can compare across sessions to
 * prove that zone commits / tick writes landed in the right world.
 */
export function gridLiveChecksum(world?: GridWorld): string {
  return gridLiveChecksums(world).world;
}

/**
 * Per-field live checksums plus the whole-world digest. One pass computes both
 * so `get_grid_status` can attribute a change to a field without re-hashing:
 * `fields` is keyed by field id, `world` folds the same `key:digest` pairs
 * `gridLiveChecksum` hashes.
 */
export function gridLiveChecksums(world?: GridWorld): {
  readonly world: string;
  readonly fields: Readonly<Record<string, string>>;
} {
  const store = resolveStore(world);
  const keys = [...store.keys()].sort();
  let hash = 0x811c9dc5;
  const fields: Record<string, string> = {};
  for (const key of keys) {
    const entry = store.get(key);
    // Hash live bytes, not the nightly cached checksum: a dropped zone write
    // or a quality close must change this value immediately.
    const live = entry === undefined ? '' : fieldLiveChecksum(entry);
    if (entry !== undefined) fields[entry.field.grid.fieldId] = live;
    for (const character of `${key}:${live}`) {
      hash ^= character.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return { world: (hash >>> 0).toString(16).padStart(8, '0'), fields };
}

/**
 * Live digest of one field's rasters, weights and accumulators — exactly the
 * bytes the whole-world checksum folds for that entry, so a per-field change
 * is attributable when a run has several fields.
 */
function fieldLiveChecksum(entry: GridFieldEntry): string {
  return hashCells(entry.field.grid, [
    ...LAYER_NAMES.map((name) => entry.field.layers[name]),
    entry.field.tickWeight,
    entry.field.tickWeightThermal,
    ...QUALITY_CHANNELS.map((channel) => entry.field.runningDayQ[channel]),
    entry.field.qDay,
  ]);
}

/** Last tick's per-field stats (diagnostics; reset with the store). */
let lastStats: readonly GridFieldStats[] = [];

/**
 * Per-field stats from the most recent `applyGridTickToState` call. Pass the
 * tick's world to read that world's own stats; the no-argument form keeps the
 * legacy process-global view for direct engine calls.
 */
export function lastGridTickStats(
  world?: GridWorld,
): readonly GridFieldStats[] {
  return world?.lastStats ?? lastStats;
}

/**
 * Run-scoped grid world keyed `${seed}::${fieldId}`: sessions own one world each, the
 * module-global store is the default for direct calls, and worlds are disposed by
 * dropping the reference. Snapshot/restore move truth between worlds.
 */
export interface GridWorld {
  readonly store: Map<string, GridFieldEntry>;
  /** Roll-up memo scoped to this run; never share across concurrent runs. */
  readonly rollupCache: RollupCache;
  /** Most recent per-field tick stats for this world (diagnostics only). */
  lastStats: readonly GridFieldStats[];
}

/** Allocates an empty run-scoped grid world. */
export function createGridWorld(
  rollupCache: RollupCache = createRollupCache(),
): GridWorld {
  return {
    store: new Map<string, GridFieldEntry>(),
    rollupCache,
    lastStats: [],
  };
}

/** Run-scoped live store: key `${seed}::${fieldId}` (single run per key). */
const gridStore = new Map<string, GridFieldEntry>();

/** Resolves the store for an explicit world, else the shared default. */
function resolveStore(
  world: GridWorld | undefined,
): Map<string, GridFieldEntry> {
  return world?.store ?? gridStore;
}

/**
 * Clears a grid world (the shared default when omitted). Tests use this for
 * the default store; sessions dispose their own worlds by dropping them.
 */
export function resetGridTickStore(world?: GridWorld): void {
  resolveStore(world).clear();
  if (world === undefined) {
    pendingZoneCommitDeltas.clear();
    pendingZoneCommitDeltasBySeed.clear();
    lastStats = [];
    return;
  }
  pendingZoneCommitDeltasByWorld.delete(world);
  world.lastStats = [];
}

/**
 * Per-zone soil/deposit delta emitted by a zone commit (`writeZonePlots`)
 * and drained by that field's next grid tick. Values are additions to the
 * zone's strip cells: N/P/K kg/ha, pH and organic-matter points, and spray
 * deposit in label multiples (x-label).
 */
export interface ZoneCommitDelta {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly nitrogenKgHa?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
  readonly ph?: number;
  readonly organicMatterPct?: number;
  readonly sprayDeposit?: number;
  /**
   * Share of the zone the pass worked (0..1, from the work-order coverage
   * mask). When present and below 1 the delta lands on that share of the
   * zone's strip cells instead of the whole strip; omitted keeps the legacy
   * whole-strip write.
   */
  readonly workedFraction?: number;
}

interface PendingZoneCommitDelta {
  readonly fieldId: string;
  readonly zoneId: string;
  nitrogenKgHa: number;
  phosphorusKgHa: number;
  potassiumKgHa: number;
  ph: number;
  organicMatterPct: number;
  sprayDeposit: number;
  workedFraction: number;
}

// Bounded by field x zone: repeated commits merge instead of growing, and a
// field's next tick drains its rows. The unscoped map stays the default for
// callers with no world handle (same seam as notifyZoneCommits); a caller
// holding a world or seed scopes its rows so two sessions never share them.
const pendingZoneCommitDeltas = new Map<string, PendingZoneCommitDelta>();
const pendingZoneCommitDeltasByWorld = new WeakMap<
  GridWorld,
  Map<string, PendingZoneCommitDelta>
>();
const pendingZoneCommitDeltasBySeed = new Map<
  string,
  Map<string, PendingZoneCommitDelta>
>();

/** Pending map for one scope (world, seed, or the unscoped default). */
function pendingDeltaMap(
  scope?: GridWorld | string,
): Map<string, PendingZoneCommitDelta> {
  if (scope === undefined) return pendingZoneCommitDeltas;
  if (typeof scope === 'string') {
    const existing = pendingZoneCommitDeltasBySeed.get(scope);
    if (existing !== undefined) return existing;
    const created = new Map<string, PendingZoneCommitDelta>();
    pendingZoneCommitDeltasBySeed.set(scope, created);
    return created;
  }
  const existing = pendingZoneCommitDeltasByWorld.get(scope);
  if (existing !== undefined) return existing;
  const created = new Map<string, PendingZoneCommitDelta>();
  pendingZoneCommitDeltasByWorld.set(scope, created);
  return created;
}

/** Queues (merging by field+zone) one zone commit's raster delta. */
export function queueZoneCommitDelta(
  delta: ZoneCommitDelta,
  scope?: GridWorld | string,
): void {
  const pending = pendingDeltaMap(scope);
  const key = `${delta.fieldId}::${delta.zoneId}`;
  const incomingFraction =
    delta.workedFraction === undefined
      ? 1
      : Math.max(0, Math.min(1, delta.workedFraction));
  const target = pending.get(key) ?? {
    fieldId: delta.fieldId,
    zoneId: delta.zoneId,
    nitrogenKgHa: 0,
    phosphorusKgHa: 0,
    potassiumKgHa: 0,
    ph: 0,
    organicMatterPct: 0,
    sprayDeposit: 0,
    workedFraction: incomingFraction,
  };
  target.nitrogenKgHa += delta.nitrogenKgHa ?? 0;
  target.phosphorusKgHa += delta.phosphorusKgHa ?? 0;
  target.potassiumKgHa += delta.potassiumKgHa ?? 0;
  target.ph += delta.ph ?? 0;
  target.organicMatterPct += delta.organicMatterPct ?? 0;
  target.sprayDeposit += delta.sprayDeposit ?? 0;
  target.workedFraction = Math.max(target.workedFraction, incomingFraction);
  pending.set(key, target);
}

/**
 * Drops queued zone-commit deltas for one scope (world or seed), or every
 * scope when omitted. Used by transactional batch rollback so a reversed
 * zone commit cannot still be applied by the next grid tick.
 */
export function clearPendingZoneCommitDeltas(scope?: GridWorld | string): void {
  if (scope === undefined) {
    pendingZoneCommitDeltas.clear();
    pendingZoneCommitDeltasBySeed.clear();
    return;
  }
  if (typeof scope === 'string') {
    pendingZoneCommitDeltasBySeed.delete(scope);
    return;
  }
  pendingZoneCommitDeltasByWorld.delete(scope);
}

/** Removes and returns every queued delta for one field in one scope. */
function drainZoneCommitDeltas(
  fieldId: string,
  world?: GridWorld,
  seed?: string,
): PendingZoneCommitDelta[] | undefined {
  // A scoped reader must never drain rows queued by another session; the
  // unscoped map is only the fallback for callers that supplied no scope.
  const maps: Map<string, PendingZoneCommitDelta>[] =
    world === undefined ? [pendingZoneCommitDeltas] : [];
  const worldMap =
    world === undefined ? undefined : pendingZoneCommitDeltasByWorld.get(world);
  if (worldMap !== undefined) maps.push(worldMap);
  const seedMap =
    seed === undefined ? undefined : pendingZoneCommitDeltasBySeed.get(seed);
  if (seedMap !== undefined) maps.push(seedMap);
  const drained: PendingZoneCommitDelta[] = [];
  for (const map of maps) {
    for (const [key, delta] of map) {
      if (delta.fieldId !== fieldId) continue;
      drained.push(delta);
      map.delete(key);
    }
  }
  return drained.length === 0 ? undefined : drained;
}

/** True when a merged delta would actually move a raster value. */
function zoneCommitDeltaHasChanges(delta: PendingZoneCommitDelta): boolean {
  return (
    delta.nitrogenKgHa !== 0 ||
    delta.phosphorusKgHa !== 0 ||
    delta.potassiumKgHa !== 0 ||
    delta.ph !== 0 ||
    delta.organicMatterPct !== 0 ||
    delta.sprayDeposit !== 0
  );
}

/**
 * Applies drained deltas to zone-strip cells (clamped to physical ranges), keeping
 * only the spray share wind does not carry off target. Dirty marking is skipped at
 * Night to avoid settling `q_day` from an unworked cell; touched chunks are
 * always recorded so the caller can re-mark them for the next day.
 */
function applyZoneCommitDeltas(input: {
  readonly entry: GridFieldEntry;
  readonly field: FarmState['fields'][number];
  readonly deltas: readonly PendingZoneCommitDelta[];
  readonly markDirty: boolean;
  readonly windMs?: number;
  readonly touchedChunks?: Set<number>;
}): boolean {
  const zones = (input.field.zones ?? []) as readonly ZoneWithCrop[];
  if (zones.length === 0 || !(input.field.acres > 0)) return false;
  const strips = zoneStripsForField(
    input.entry.field,
    input.field.acres,
    zones,
  );
  const grid = input.entry.field.grid;
  const layers = input.entry.field.layers;
  let changed = false;
  for (const delta of input.deltas) {
    if (!zoneCommitDeltaHasChanges(delta)) continue;
    const sprayDeposit =
      delta.sprayDeposit === 0 || input.windMs === undefined
        ? delta.sprayDeposit
        : delta.sprayDeposit *
          (1 -
            sprayDriftTransport({
              windMs: input.windMs,
              rateLPerAcre: delta.sprayDeposit,
            }).driftLossFactor);
    for (const strip of strips[delta.zoneId] ?? []) {
      const stripRowLimit =
        delta.workedFraction === undefined || delta.workedFraction >= 1
          ? strip.rows
          : Math.max(0, Math.ceil(strip.rows * delta.workedFraction));
      // The zone commit already scaled its soil delta by the worked share, so
      // the covered cells must carry that mass at `1 / share` to keep the
      // zone mean equal to the committed zone pool (and the local burn rate
      // at the full applied rate).
      const stripShare = strip.rows > 0 ? stripRowLimit / strip.rows : 1;
      const perCellScale =
        stripShare > 0 && stripShare < 1 ? 1 / stripShare : 1;
      const nitrogenDelta = delta.nitrogenKgHa * perCellScale;
      const phosphorusDelta = delta.phosphorusKgHa * perCellScale;
      const potassiumDelta = delta.potassiumKgHa * perCellScale;
      const phDelta = delta.ph * perCellScale;
      const organicMatterDelta = delta.organicMatterPct * perCellScale;
      const sprayDelta = sprayDeposit * perCellScale;
      for (let rowOffset = 0; rowOffset < stripRowLimit; rowOffset += 1) {
        const rowBase =
          (strip.startRow + rowOffset) * grid.cols + strip.startCol;
        for (let colOffset = 0; colOffset < strip.cols; colOffset += 1) {
          const cellIndex = rowBase + colOffset;
          if (nitrogenDelta !== 0) {
            layers.nitrogenKgHa[cellIndex] = Math.max(
              0,
              (layers.nitrogenKgHa[cellIndex] ?? 0) + nitrogenDelta,
            );
          }
          if (phosphorusDelta !== 0) {
            layers.phosphorusKgHa[cellIndex] = Math.max(
              0,
              (layers.phosphorusKgHa[cellIndex] ?? 0) + phosphorusDelta,
            );
          }
          if (potassiumDelta !== 0) {
            layers.potassiumKgHa[cellIndex] = Math.max(
              0,
              (layers.potassiumKgHa[cellIndex] ?? 0) + potassiumDelta,
            );
          }
          if (phDelta !== 0) {
            layers.ph[cellIndex] = Math.max(
              0,
              Math.min(14, (layers.ph[cellIndex] ?? 0) + phDelta),
            );
          }
          if (organicMatterDelta !== 0) {
            layers.organicMatterPct[cellIndex] = Math.max(
              0,
              Math.min(
                100,
                (layers.organicMatterPct[cellIndex] ?? 0) + organicMatterDelta,
              ),
            );
          }
          if (sprayDelta !== 0) {
            layers.sprayDeposit[cellIndex] = Math.max(
              0,
              (layers.sprayDeposit[cellIndex] ?? 0) + sprayDelta,
            );
          }
          changed = true;
          const chunkId = chunkOfCell(grid, cellIndex);
          if (input.markDirty) input.entry.dirty.mark(chunkId);
          input.touchedChunks?.add(chunkId);
        }
      }
    }
  }
  return changed;
}

/** Store key for one run + field. */
function storeKey(seed: string, fieldId: string): string {
  return `${seed}::${fieldId}`;
}

// @lat: [[spatial-realism#Spatial realism#Grid truth]]
// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
// @lat: [[spatial-realism#Spatial realism]]
/** True when the grid tick does anything for this state. */
export function gridTickEnabled(state: FarmState): boolean {
  return state.fields.some(
    (field) => field.gridRef !== undefined && field.zones !== undefined,
  );
}

/** Soils seed for raster alloc, read from the scalar field soil. */
function allocSoilsForField(field: FarmState['fields'][number]): AllocSoils {
  return {
    nitrogenKgHa: field.soil.nitrogenKgHa,
    phosphorusKgHa: field.soil.phosphorusKgHa,
    potassiumKgHa: field.soil.potassiumKgHa,
    ph: field.soil.ph,
    organicMatterPct: field.soil.organicMatterPct,
    moistureMm: field.soil.waterMm,
    fieldCapacityMm: field.soil.fieldCapacityMm,
    wiltingPointMm: field.soil.wiltingPointMm,
  };
}

// @lat: [[tool-plumbing#Tool plumbing#Grid observability tool#Live grid summary]]
/**
 * Zone -> cell-range strips (full-width horizontal bands in zone order), rows
 * apportioned by acreage with largest-remainder rounding; remainder rows are
 * headland. Throws when zone acreage exceeds field acreage beyond tolerance.
 */
export function zoneStripsForField(
  field: { readonly grid: { readonly rows: number; readonly cols: number } },
  fieldAcres: number,
  zones: ReadonlyArray<{ readonly id: string; readonly acres: number }>,
): Readonly<Record<string, readonly ZoneStrip[]>> {
  const out: Record<string, readonly ZoneStrip[]> = {};
  if (!(fieldAcres > 0)) throw new RangeError('field acres must be positive');
  const weights = zones.map((zone) =>
    Number.isFinite(zone.acres)
      ? Math.max(0, Math.min(fieldAcres, zone.acres))
      : 0,
  );
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  if (weightTotal > fieldAcres + ZONE_ACRES_TOLERANCE) {
    throw new RangeError(
      `zone acres ${weightTotal} exceed field acres ${fieldAcres}`,
    );
  }
  const usableRows =
    weightTotal <= 0
      ? 0
      : Math.min(
          field.grid.rows,
          Math.floor((field.grid.rows * weightTotal) / fieldAcres),
        );
  const exact = weights.map((weight) =>
    weightTotal > 0 ? (usableRows * weight) / weightTotal : 0,
  );
  const allocation = exact.map((value) => Math.floor(value));
  let remainder =
    usableRows - allocation.reduce((sum, value) => sum + value, 0);
  const byRemainder = zones
    .map((_, index) => index)
    .filter((index) => (weights[index] ?? 0) > 0)
    .sort((left, right) => {
      const leftFraction = (exact[left] ?? 0) - (allocation[left] ?? 0);
      const rightFraction = (exact[right] ?? 0) - (allocation[right] ?? 0);
      return rightFraction - leftFraction || left - right;
    });
  for (const index of byRemainder) {
    if (remainder <= 0) break;
    allocation[index] = (allocation[index] ?? 0) + 1;
    remainder -= 1;
  }
  let row = 0;
  for (let zoneIndex = 0; zoneIndex < zones.length; zoneIndex += 1) {
    const zone = zones[zoneIndex];
    if (zone === undefined) continue;
    const rows = allocation[zoneIndex] ?? 0;
    out[zone.id] =
      rows <= 0
        ? []
        : [{ startRow: row, startCol: 0, rows, cols: field.grid.cols }];
    row += rows;
  }
  return out;
}

/**
 * One empty per-zone weather accumulator (min starts at +inf so the first
 * sample wins; finalize clamps an untouched accumulator to neutral).
 */
function emptyZoneWeatherAccumulator(): GridZoneWeatherAccumulator {
  return {
    cells: 0,
    tempDeltaC: {
      sum: 0,
      min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY,
    },
    precipFactor: {
      sum: 0,
      min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY,
    },
    hailSwath01: {
      sum: 0,
      min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY,
    },
    driftExposure01: {
      sum: 0,
      min: Number.POSITIVE_INFINITY,
      max: Number.NEGATIVE_INFINITY,
    },
  };
}

/** Accumulates one cell's weather delta into a zone's bounded summary. */
function accumulateZoneWeather(
  accumulator: GridZoneWeatherAccumulator,
  delta: {
    readonly tempDeltaC: number;
    readonly precipFactor: number;
    readonly hailSwath01: number;
    readonly driftExposure01: number;
  },
): void {
  const channels = [
    ['tempDeltaC', delta.tempDeltaC],
    ['precipFactor', delta.precipFactor],
    ['hailSwath01', delta.hailSwath01],
    ['driftExposure01', delta.driftExposure01],
  ] as const;
  accumulator.cells += 1;
  for (const [channel, value] of channels) {
    const bucket = accumulator[channel];
    bucket.sum += value;
    if (value < bucket.min) bucket.min = value;
    if (value > bucket.max) bucket.max = value;
  }
}

/** Converts a mutable accumulator into the published bounded summary. */
function finalizeZoneWeather(
  accumulator: GridZoneWeatherAccumulator,
): GridZoneWeatherSummary {
  const channel = (bucket: {
    sum: number;
    min: number;
    max: number;
  }): GridZoneWeatherChannel =>
    accumulator.cells === 0
      ? { min: 0, mean: 0, max: 0 }
      : {
          min: bucket.min,
          mean: bucket.sum / accumulator.cells,
          max: bucket.max,
        };
  return {
    cells: accumulator.cells,
    tempDeltaC: channel(accumulator.tempDeltaC),
    precipFactor: channel(accumulator.precipFactor),
    hailSwath01: channel(accumulator.hailSwath01),
    driftExposure01: channel(accumulator.driftExposure01),
  };
}

/**
 * Per-row zone id for the full-width zone strips (headland rows are unzoned).
 * Mirrors the strips `closeNightChunks` rolls up so the weather summary lands
 * on the same zone the quality close does.
 */
function zoneRowIdsForField(
  field: FieldGrid,
  source: FarmState['fields'][number],
): ReadonlyArray<string | undefined> {
  const rows: Array<string | undefined> = new Array(field.grid.rows);
  const zones = (source.zones ?? []) as readonly ZoneWithCrop[];
  if (zones.length === 0 || !(source.acres > 0)) return rows;
  const strips = zoneStripsForField(field, source.acres, zones);
  for (const [zoneId, zoneStrips] of Object.entries(strips)) {
    for (const strip of zoneStrips as readonly ZoneStrip[]) {
      for (
        let rowIndex = strip.startRow;
        rowIndex < strip.startRow + strip.rows;
        rowIndex += 1
      ) {
        if (rowIndex >= 0 && rowIndex < rows.length) rows[rowIndex] = zoneId;
      }
    }
  }
  return rows;
}

/**
 * Per-row zone soil for the pH/organic-matter mirror: each strip row resolves
 * to its zone's stored soil, falling back to the scalar field soil. Returns
 * null when the field carries no zone soils, keeping the legacy mirror exact.
 */
function zoneSoilRowsForField(
  field: FieldGrid,
  source: FarmState['fields'][number],
): Array<FarmState['fields'][number]['soil'] | undefined> | null {
  const zones = (source.zones ?? []) as readonly ZoneWithCrop[];
  const zoneSoils = source.zoneSoils;
  if (zones.length === 0 || zoneSoils === undefined || !(source.acres > 0)) {
    return null;
  }
  const strips = zoneStripsForField(field, source.acres, zones);
  const rows: Array<FarmState['fields'][number]['soil'] | undefined> =
    new Array(field.grid.rows);
  for (const zone of zones) {
    const soil = zoneSoils[zone.id];
    if (soil === undefined) continue;
    for (const strip of strips[zone.id] ?? []) {
      for (
        let row = strip.startRow;
        row < strip.startRow + strip.rows;
        row += 1
      ) {
        rows[row] = soil;
      }
    }
  }
  return rows;
}

/**
 * Allocates (or returns) the live grid for a field: LOD guard first
 * (`decideLOD`, downgrade 1->5->10 with a stored warning — never silent),
 * then `allocFieldGrid` + `seedSoils` (`grid.soil` stream, cell-keyed).
 * Re-allocs when the seed or the LOD inputs change.
 */
export function ensureFieldGrid(input: {
  readonly seed: string;
  readonly fieldId: string;
  readonly widthM: number;
  readonly lengthM: number;
  readonly requestedCellM: 1 | 5 | 10;
  readonly soils: AllocSoils;
  readonly maxGridMB?: number;
  /** Run-scoped world; the shared default preserves legacy behavior. */
  readonly world?: GridWorld;
  readonly strictLODEnforcementEnabled?: boolean;
}): GridFieldEntry {
  const maxGridMB = input.maxGridMB ?? DEFAULT_MAX_GRID_MB;
  const key = storeKey(input.seed, input.fieldId);
  const geometry1m = gridGeometryFor(input.widthM, input.lengthM, 1);
  const base1mCells = geometry1m.cells;
  const estCellsFor = (cellM: 1 | 5 | 10): number =>
    gridGeometryFor(input.widthM, input.lengthM, cellM).cells;
  const lodInput = {
    base1mCells,
    layers: GRID_ESTIMATE_LAYERS,
    requestedCellM: input.requestedCellM,
    maxGridMB,
    widthM: input.widthM,
    heightM: input.lengthM,
  };
  const decision =
    input.strictLODEnforcementEnabled === true
      ? enforceLOD(lodInput).decision
      : decideLOD(lodInput);
  const store = resolveStore(input.world);
  const existing = store.get(key);
  if (
    existing !== undefined &&
    existing.cellM === decision.cellM &&
    existing.field.grid.cells === estCellsFor(decision.cellM)
  ) {
    return existing;
  }
  const field = allocFieldGrid(
    input.fieldId,
    input.widthM,
    input.lengthM,
    decision.cellM,
    input.soils,
  );
  seedSoils(field, input.seed, 5, 2);
  const dirty = new DirtyChunks(field.grid.chunks);
  dirty.markAll();
  const checksum = hashCells(
    field.grid,
    LAYER_NAMES.map((name) => field.layers[name]),
  );
  const entry: GridFieldEntry = {
    seed: input.seed,
    field,
    dirty,
    cellM: decision.cellM,
    maxGridMB,
    lodDecision: decision,
    lodWarning: decision.warning,
    lodWarned: false,
    lastNightClosed: null,
    lastNightClosedChunks: [],
    lastDayClose: null,
    checksum,
    thermalUnweighted: new Float32Array(field.grid.cells),
    thermalCount: new Float32Array(field.grid.cells),
    zoneIndexCacheKey: null,
    zoneIndexCache: null,
    waterEtMm: 0,
    waterPrecipMm: 0,
    weatherByZone: {},
  };
  store.set(key, entry);
  return entry;
}

/** Live entry lookup (undefined when the field never allocated). */
export function gridEntryFor(
  seed: string,
  fieldId: string,
  world?: GridWorld,
): GridFieldEntry | undefined {
  return resolveStore(world).get(storeKey(seed, fieldId));
}

/** Refreshes the archive checksum over all rasters of one entry. */
function refreshChecksum(entry: GridFieldEntry): string {
  const checksum = hashCells(
    entry.field.grid,
    LAYER_NAMES.map((name) => entry.field.layers[name]),
  );
  entry.checksum = checksum;
  return checksum;
}

/**
 * The crop driving this field's grid truth: a live field stand or, for
 * zone-planted realism fields, the first live zone stand (zones are ordered
 * and stable). Mixed-zone crops use their shared rollup crop id when present;
 * per-zone demand divergence is deferred, but Night close must still run for
 * every zone-planted field.
 */
function activeCropForField(field: FarmState['fields'][number]): {
  readonly cropId: string;
  readonly stage: string;
  readonly baseTempC: number;
  readonly upperTempC: number;
  readonly gddTarget: number;
  readonly yieldPotentialPerAcre: number;
  readonly yieldUnit: string;
} | null {
  const stand = field.cropStand;
  if (stand !== undefined && stand.stage !== 'failed') {
    return {
      cropId: stand.cropId,
      stage: stand.stage,
      baseTempC: stand.baseTempC,
      upperTempC: stand.upperTempC ?? 32,
      gddTarget: stand.gddTarget,
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      yieldUnit: stand.yieldUnit,
    };
  }
  const zones = (field.zones ?? []) as readonly ZoneWithCrop[];
  for (const zone of zones) {
    const zoneStand = zone.cropStand;
    if (zoneStand === undefined || zoneStand.stage === 'failed') continue;
    return {
      cropId: zoneStand.cropId,
      stage: zoneStand.stage,
      baseTempC: zoneStand.baseTempC ?? 10,
      upperTempC: zoneStand.upperTempC ?? 32,
      gddTarget: zoneStand.gddTarget ?? 1425,
      yieldPotentialPerAcre: zoneStand.yieldPotentialPerAcre ?? 100,
      yieldUnit: zoneStand.yieldUnit ?? 'bu',
    };
  }
  const rollupCropId = fieldRollupCropId(zones);
  return rollupCropId === null
    ? null
    : {
        cropId: rollupCropId,
        baseTempC: 10,
        upperTempC: 32,
        gddTarget: 1425,
        yieldPotentialPerAcre: 100,
        yieldUnit: 'bu',
      };
}

/** A field is cropped when it carries a live field or zone-planted stand. */
function isCroppedField(field: FarmState['fields'][number]): boolean {
  return activeCropForField(field) !== null;
}

/**
 * Public read-only view of the Night-close gate: true when the field carries
 * a live field or zone-planted stand, so a Night tick closes `qDay` instead
 * of only resetting the running-day accumulators.
 */
export function gridFieldCropped(field: FarmState['fields'][number]): boolean {
  return isCroppedField(field);
}

/**
 * Per-phase per-cell update over dirty chunks only: water, nutrient, spray and
 * physical quality from the shared kernels with state-derived modifiers; absent
 * channels stay neutral 1.0 and all samples are clamped.
 */
function updateDirtyChunks(input: {
  readonly entry: GridFieldEntry;
  readonly field: FarmState['fields'][number];
  readonly seed: string;
  readonly clock: SimClock;
  readonly dayPrecipMm: number;
  readonly dayEt0Mm: number;
  readonly dayTMinC: number;
  readonly dayTMaxC: number;
  /** Day-level wet flag from the field weather (drives the precip split). */
  readonly isWetDay: boolean;
  readonly windMs: number;
  readonly windDirectionDeg: number;
  readonly hailActive: boolean;
  /** Regional hail intensity band from the active event's severity (1 = none). */
  readonly hailRegionalIntensity?: number;
  readonly fieldId: string;
  readonly cropId: string | null;
  /** Active crop stage, used for the shared stage-weighted hail factor. */
  readonly cropStage?: string;
  readonly baseTempC: number;
  readonly upperTempC: number;
  /** Crop GDD target for the beta-shaped demand curve (F10). */
  readonly gddTarget: number;
  /** Full-season nutrient totals (null when the crop has no demand profile). */
  readonly totals: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  } | null;
  /** Opt-in reserved raster kernels; the five live layers never depend on it. */
  readonly enableReservedKernels: boolean;
  readonly microclimateLocationM?: FieldLocation;
  readonly microclimateHailRiskMultiplier?: number;
  readonly microclimateFrostPocketOffsetC?: number;
  readonly microclimateRelativeElevationM?: number | undefined;
}): boolean {
  const { entry } = input;
  const dirtyChunks = entry.dirty.dirtyList();
  if (dirtyChunks.length === 0) return false;
  let etMm = 0;
  let precipMm = 0;
  const centroidM = fieldLocationFromId(input.fieldId);
  const convectiveCell = convectiveCellForDay(input.seed, input.clock.day);
  const reservedInputs: ReservedCellInput[] = [];
  const cellDeltaOptions: CellDeltaOptions = {
    windDirectionDeg: input.windDirectionDeg,
    isWetDay: input.isWetDay,
    convectiveCellIntensity: Math.round(convectiveCell.intensity * 1000) / 1000,
    ...(input.microclimateLocationM === undefined
      ? {}
      : { locationM: input.microclimateLocationM }),
    ...(input.microclimateRelativeElevationM === undefined
      ? {}
      : { relativeElevationM: input.microclimateRelativeElevationM }),
    ...(input.microclimateHailRiskMultiplier === undefined
      ? {}
      : { hailRiskMultiplier: input.microclimateHailRiskMultiplier }),
    ...(input.microclimateFrostPocketOffsetC === undefined
      ? {}
      : { frostPocketOffsetC: input.microclimateFrostPocketOffsetC }),
  };
  const swath = hailSwathForDay(
    input.seed,
    input.fieldId,
    input.clock.day,
    input.hailActive ? 1 : 0,
    input.windDirectionDeg,
    input.microclimateLocationM,
  );
  const field = input.field;
  const drainage = field.drainage;
  // Same relief-share ratio as `drainedWaterloggingFactor`; 0 when no tile.
  const tile01 =
    drainage !== undefined &&
    drainage.tileInstalled === true &&
    drainage.tile !== null
      ? clampQuality(
          effectiveDrainageCoefficientMmPerDay(drainage, input.clock.day) /
            Math.max(1, drainage.tile.drainageCoefficientMmPerDay),
        )
      : 0;
  const soilTempC = field.soil.temperatureC;
  const zones = (field.zones ?? []) as readonly ZoneWithCrop[];
  const zoneRowIds = zoneRowIdsForField(entry.field, field);
  const pestPressure = {
    weeds: Math.max(
      0,
      field.weedSeedbank ?? 0,
      ...zones.map((zone) => zone.weedSeedbank ?? 0),
    ),
    insects: Math.max(0, ...zones.map((zone) => zone.pestLevel ?? 0)),
    disease: Math.max(0, ...zones.map((zone) => zone.diseaseLevel ?? 0)),
  };
  const hasPestData =
    pestPressure.weeds > 0 ||
    pestPressure.insects > 0 ||
    pestPressure.disease > 0;
  // The grid pest-quality channel shares the scalar pest-quality truth, so the
  // seeded wildlife factor is part of the combined quality instead of a
  // parallel channel that disagrees with `fieldPestQuality` in agronomy.
  const fieldWildlifeFactor = wildlifeFieldFactor(
    input.field,
    input.clock,
    input.seed,
  );
  const fieldPestQuality = clampQuality(
    (hasPestData ? pestQuality(pestPressure) : 1) * fieldWildlifeFactor,
  );
  const fieldManagementQuality =
    input.cropId === null
      ? 1
      : clampQuality(
          refinedRotationQualityFactor(field.fieldHistory, input.cropId),
        );
  const totals = input.totals;
  const running = {
    water: 0,
    nutrient: 0,
    thermal: 0,
    thermalUnweighted: 0,
    pest: 0,
    physical: 0,
    management: 0,
  };
  const weight = { plain: 0, thermal: 0, thermalCount: 0 };
  const layers = entry.field.layers;
  // Zone soil truth for the pH/OM mirror: a zone commit updates `zoneSoils`,
  // so the next dirty chunk mirrors the committed value instead of resetting
  // the cell to the scalar field soil. Falls back per row when absent.
  const zoneSoilRows = zoneSoilRowsForField(entry.field, field);
  for (const chunkId of dirtyChunks) {
    for (const cellIndex of cellsOfChunk(entry.field.grid, chunkId)) {
      const delta = cellDelta(
        entry.field.grid,
        chunkId,
        cellIndex,
        input.seed,
        input.clock.day,
        input.clock.phase,
        swath,
        input.windMs,
        cellDeltaOptions,
        undefined,
        undefined,
        centroidM,
        convectiveCell,
      );
      const cellInputs = cellWeatherInputs(
        input.dayPrecipMm / 4,
        input.dayTMinC,
        input.dayTMaxC,
        delta,
      );
      // Bounded per-zone weather summary (no per-cell weather raster).
      const cellRow = Math.floor(cellIndex / entry.field.grid.cols);
      const zoneId = zoneRowIds[cellRow];
      if (zoneId !== undefined) {
        const accumulator =
          entry.weatherByZone[zoneId] ?? emptyZoneWeatherAccumulator();
        entry.weatherByZone[zoneId] = accumulator;
        accumulateZoneWeather(accumulator, delta);
      }
      // Mirror the scalar field state into the rasters the kernels read, so
      // compaction actually penalizes infiltration and pH / organic matter
      // are not frozen at allocation.
      layers.compaction01[cellIndex] = clampQuality(field.compaction ?? 0);
      const mirrorSoil =
        zoneSoilRows === null
          ? field.soil
          : (zoneSoilRows[Math.floor(cellIndex / entry.field.grid.cols)] ??
            field.soil);
      layers.ph[cellIndex] = Number.isFinite(mirrorSoil.ph)
        ? mirrorSoil.ph
        : (layers.ph[cellIndex] ?? 0);
      layers.organicMatterPct[cellIndex] = Number.isFinite(
        mirrorSoil.organicMatterPct,
      )
        ? mirrorSoil.organicMatterPct
        : (layers.organicMatterPct[cellIndex] ?? 0);
      const moisture = layers.moistureMm[cellIndex] ?? 0;
      const etPotentialMm = input.dayEt0Mm / 4;
      const water = waterCellTick({
        waterMm: moisture,
        precipMm: cellInputs.precipMm,
        et0Mm: etPotentialMm,
        fieldCapacityMm: entry.field.fieldCapacityMm,
        wiltingPointMm: entry.field.wiltingPointMm,
        tile01,
        compaction01: layers.compaction01[cellIndex] ?? 0,
        drainageRateMmPerHour: drainageRateMmPerHour(mirrorSoil.texture),
      });
      layers.moistureMm[cellIndex] = water.waterMm;
      etMm += water.evapotranspirationMm;
      precipMm += cellInputs.precipMm;
      const waterQuality =
        etPotentialMm > 1e-9
          ? clampQuality(water.evapotranspirationMm / etPotentialMm)
          : 1;
      // Wet-excess debit: waterQuality is 1 whenever ET is not water-limited,
      // so excess precipitation used to settle to the same q_day on every
      // cell. Charge the pre-drain plant-available water fraction through the
      // same waterlogging band the scalar path uses.
      const pawSpan = entry.field.fieldCapacityMm - entry.field.wiltingPointMm;
      const preDrainWetness =
        pawSpan > 1e-9
          ? clampQuality(
              (moisture + cellInputs.precipMm - entry.field.wiltingPointMm) /
                pawSpan,
            )
          : 0;
      const waterloggingQuality = waterloggingStressFactor(
        preDrainWetness,
        WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
        WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
      );
      // The cell temperature delta feeds both ends of thermal quality; the
      // frost side previously read only the field scalar soil temperature.
      const cellFrostTempC = Number.isFinite(soilTempC)
        ? soilTempC + delta.tempDeltaC
        : Number.NaN;
      const thermalQuality = Number.isFinite(cellFrostTempC)
        ? clampQuality(
            Math.min(
              heatStressFactor(cellInputs.tMaxC, input.upperTempC),
              frostStressFactor(cellFrostTempC, 0),
            ),
          )
        : 1;
      const gddTick =
        input.cropId === null
          ? 0
          : Math.max(
              0,
              (cellInputs.tMinC + cellInputs.tMaxC) / 2 - input.baseTempC,
            ) / 4;
      let nutrientQuality = 1;
      if (
        totals !== null &&
        (totals.nitrogenKgHa > 0 ||
          totals.phosphorusKgHa > 0 ||
          totals.potassiumKgHa > 0)
      ) {
        const cellNitrogen = layers.nitrogenKgHa[cellIndex] ?? 0;
        const cellPhosphorus = layers.phosphorusKgHa[cellIndex] ?? 0;
        const cellPotassium = layers.potassiumKgHa[cellIndex] ?? 0;
        const gddBefore = layers.gddAccum[cellIndex] ?? 0;
        const gddAfter = gddBefore + gddTick;
        const shapes =
          input.cropId === null ? null : cropUptakeShapes(input.cropId);
        // Beta-shaped demand over the cell's GDD interval (F10), matching the
        // scalar `applyCropNutrientUptake` curve instead of a flat 1/1460th.
        const demandFor = (
          total: number,
          nutrient: 'nitrogen' | 'phosphorus' | 'potassium',
        ): number =>
          shapes === null
            ? total / GRID_TICKS_PER_YEAR
            : nutrientDemandForGddInterval(
                total,
                gddBefore,
                gddAfter,
                input.gddTarget,
                shapes[nutrient],
              );
        const demandN = demandFor(totals.nitrogenKgHa, 'nitrogen');
        const tick = nutrientCellTick(
          {
            nitrogenKgHa: cellNitrogen,
            phosphorusKgHa: cellPhosphorus,
            potassiumKgHa: cellPotassium,
            demandN,
            demandP: demandFor(totals.phosphorusKgHa, 'phosphorus'),
            demandK: demandFor(totals.potassiumKgHa, 'potassium'),
            fixationN:
              demandN > 0 && input.cropId !== null
                ? demandN *
                  cropNitrogenFixationFraction(input.cropId, cellNitrogen)
                : 0,
            // No cell-level OM mineralisation credit: the scalar path owns
            // mineralisation and does not debit OM from the raster (F03).
            mineralizedN: 0,
          },
          totals.nitrogenKgHa,
          totals.phosphorusKgHa,
          totals.potassiumKgHa,
        );
        nutrientQuality = tick.nutrientQuality;
        // The rasters are the live pool: uptake debits each nutrient, clamped
        // at zero so a short pool cannot go negative.
        layers.nitrogenKgHa[cellIndex] = Math.max(
          0,
          cellNitrogen - tick.uptakeN,
        );
        layers.phosphorusKgHa[cellIndex] = Math.max(
          0,
          cellPhosphorus - tick.uptakeP,
        );
        layers.potassiumKgHa[cellIndex] = Math.max(
          0,
          cellPotassium - tick.uptakeK,
        );
      }
      // The default path advances the thermal layer here; the reserved-kernel
      // path below advances the same layer from this tick value, so only one
      // of the two may write it.
      if (!input.enableReservedKernels) {
        layers.gddAccum[cellIndex] =
          (layers.gddAccum[cellIndex] ?? 0) + gddTick;
      }
      running.water = 0;
      running.nutrient = 0;
      running.thermal = 0;
      running.thermalUnweighted = 0;
      running.pest = 0;
      running.physical = 0;
      running.management = 0;
      weight.plain = 0;
      weight.thermal = 0;
      weight.thermalCount = 0;
      const sprayBefore = layers.sprayDeposit[cellIndex] ?? 0;
      const damageBefore = layers.damage01[cellIndex] ?? 0;
      const spray = sprayDepositCell({
        rateVsLabel: sprayBefore,
        nozzleCoverage: 1,
        driftRetention: 1 - delta.driftExposure01,
      });
      layers.sprayDeposit[cellIndex] = spray.deposit;
      const damage01 = clampQuality(
        Math.min(SPRAY_DAMAGE_CAP, damageBefore + spray.damage),
      );
      layers.damage01[cellIndex] = damage01;
      const cellHailIntensity = clampQuality(
        delta.hailSwath01 * (input.hailRegionalIntensity ?? 1),
      );
      const hailQualityFactor =
        cellHailIntensity > 0
          ? hailDamageFactor({
              intensity: cellHailIntensity,
              ...(input.cropStage === undefined
                ? {}
                : { stage: input.cropStage }),
            })
          : 1;
      const physicalQuality = clampQuality(
        hailQualityFactor * (1 - damage01) * waterloggingQuality,
      );
      // Drift exposure is a real management input at any label rate, not only
      // once tissue damage crosses the over-rate trigger.
      const cellManagementQuality = clampQuality(
        fieldManagementQuality *
          (1 - DRIFT_QUALITY_DEBIT * delta.driftExposure01),
      );
      accumulateQualityTick(running, weight, {
        waterQuality,
        nutrientQuality,
        thermalQuality,
        pestQuality: fieldPestQuality,
        physicalQuality,
        managementQuality: cellManagementQuality,
        gddTick,
      });
      if (input.enableReservedKernels) {
        reservedInputs.push({
          cellIndex,
          emergence01: layers.emergence01[cellIndex] ?? 0,
          gddAccum: layers.gddAccum[cellIndex] ?? 0,
          sprayDeposit: sprayBefore,
          weedSeedbank01: layers.weedSeedbank01[cellIndex] ?? 0,
          damage01: damageBefore,
          qWater: layers.qWater[cellIndex] ?? 0,
          qNutrient: layers.qNutrient[cellIndex] ?? 0,
          qThermal: layers.qThermal[cellIndex] ?? 0,
          qPest: layers.qPest[cellIndex] ?? 0,
          qPhysical: layers.qPhysical[cellIndex] ?? 0,
          qManagement: layers.qManagement[cellIndex] ?? 0,
          gddTick,
          emergenceRatePerGdd:
            input.cropId === null ? 0 : 1 / RESERVED_EMERGENCE_GDD_REQUIREMENT,
          rateVsLabel: sprayBefore,
          nozzleCoverage: 1,
          driftRetention: 1 - delta.driftExposure01,
          seedbankGrowth:
            pestPressure.weeds > 0 ? RESERVED_SEEDBANK_GROWTH_PER_TICK : 0,
          qSamples: {
            water: waterQuality,
            nutrient: nutrientQuality,
            thermal: thermalQuality,
            pest: fieldPestQuality,
            physical: physicalQuality,
            management: cellManagementQuality,
          },
        });
      }
      entry.field.runningDayQ.water[cellIndex] =
        (entry.field.runningDayQ.water[cellIndex] ?? 0) + running.water;
      entry.field.runningDayQ.nutrient[cellIndex] =
        (entry.field.runningDayQ.nutrient[cellIndex] ?? 0) + running.nutrient;
      entry.field.runningDayQ.thermal[cellIndex] =
        (entry.field.runningDayQ.thermal[cellIndex] ?? 0) + running.thermal;
      entry.field.runningDayQ.pest[cellIndex] =
        (entry.field.runningDayQ.pest[cellIndex] ?? 0) + running.pest;
      entry.field.runningDayQ.physical[cellIndex] =
        (entry.field.runningDayQ.physical[cellIndex] ?? 0) + running.physical;
      entry.field.runningDayQ.management[cellIndex] =
        (entry.field.runningDayQ.management[cellIndex] ?? 0) +
        running.management;
      entry.field.tickWeight[cellIndex] =
        (entry.field.tickWeight[cellIndex] ?? 0) + weight.plain;
      entry.field.tickWeightThermal[cellIndex] =
        (entry.field.tickWeightThermal[cellIndex] ?? 0) + weight.thermal;
      entry.thermalUnweighted[cellIndex] =
        (entry.thermalUnweighted[cellIndex] ?? 0) + running.thermalUnweighted;
      entry.thermalCount[cellIndex] =
        (entry.thermalCount[cellIndex] ?? 0) + weight.thermalCount;
    }
  }
  if (input.enableReservedKernels && reservedInputs.length > 0) {
    for (const patch of advanceReservedKernels(reservedInputs)) {
      layers.emergence01[patch.cellIndex] = patch.emergence01;
      layers.gddAccum[patch.cellIndex] = patch.gddAccum;
      layers.sprayDeposit[patch.cellIndex] = patch.sprayDeposit;
      layers.weedSeedbank01[patch.cellIndex] = patch.weedSeedbank01;
      layers.damage01[patch.cellIndex] = patch.damage01;
      layers.qWater[patch.cellIndex] = patch.qWater;
      layers.qNutrient[patch.cellIndex] = patch.qNutrient;
      layers.qThermal[patch.cellIndex] = patch.qThermal;
      layers.qPest[patch.cellIndex] = patch.qPest;
      layers.qPhysical[patch.cellIndex] = patch.qPhysical;
      layers.qManagement[patch.cellIndex] = patch.qManagement;
    }
  }
  entry.waterEtMm += etMm;
  entry.waterPrecipMm += precipMm;
  return true;
}

/** Rounds a burn factor for the bounded receipt. */
function roundBurnFactor(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * Bounded burn summary over a field's zone cells at the Night close. A cell
 * is burned when any of its N/P/K factors sits below 1 and at the floor when
 * any factor is pinned at its floor; `worstFactor` is the minimum across the
 * three. Reads the live rasters and returns counts per zone, never a per-cell
 * array.
 */
function burnReceiptForZones(input: {
  readonly field: FieldGrid;
  readonly zoneCells: Readonly<Record<string, readonly number[]>>;
  readonly totals: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  } | null;
}): GridBurnReceipt | undefined {
  const totals = input.totals;
  if (totals === null) return undefined;
  const layers = input.field.layers;
  const byZone: Record<string, GridBurnZoneReceipt> = {};
  let cells = 0;
  let burnedCells = 0;
  let floorCells = 0;
  let worstFactor = 1;
  for (const [zoneId, zoneCellIndexes] of Object.entries(input.zoneCells)) {
    let zoneBurned = 0;
    let zoneFloor = 0;
    let zoneWorst = 1;
    for (const cellIndex of zoneCellIndexes) {
      const factors = burnFactorsForSoil({
        soilNitrogenKgHa: layers.nitrogenKgHa[cellIndex] ?? 0,
        soilPhosphorusKgHa: layers.phosphorusKgHa[cellIndex] ?? 0,
        soilPotassiumKgHa: layers.potassiumKgHa[cellIndex] ?? 0,
        totalNitrogen: totals.nitrogenKgHa,
        totalPhosphorus: totals.phosphorusKgHa,
        totalPotassium: totals.potassiumKgHa,
      });
      const worst = Math.min(
        factors.burnFactor,
        factors.phosphorusBurn,
        factors.potassiumBurn,
      );
      if (worst < 1 - 1e-9) zoneBurned += 1;
      if (
        factors.burnFactor <= N_BURN_FLOOR + 1e-9 ||
        factors.phosphorusBurn <= PK_BURN_FLOOR + 1e-9 ||
        factors.potassiumBurn <= PK_BURN_FLOOR + 1e-9
      ) {
        zoneFloor += 1;
      }
      zoneWorst = Math.min(zoneWorst, worst);
    }
    byZone[zoneId] = {
      cells: zoneCellIndexes.length,
      burnedCells: zoneBurned,
      floorCells: zoneFloor,
      worstFactor: roundBurnFactor(zoneWorst),
    };
    cells += zoneCellIndexes.length;
    burnedCells += zoneBurned;
    floorCells += zoneFloor;
    worstFactor = Math.min(worstFactor, zoneWorst);
  }
  return {
    cells,
    burnedCells,
    floorCells,
    worstFactor: roundBurnFactor(worstFactor),
    byZone,
  };
}

/**
 * Night close for cropped chunks only: `closeDayCell` per cell in dirty
 * chunks, then `qDayRollup` zone means over the V1 zone strips (byZone)
 * and the acres-weighted field mean. Fallow fields and clean chunks are
 * skipped; fallow dirty bits age out (cleared without closing).
 */
function closeNightChunks(input: {
  readonly entry: GridFieldEntry;
  readonly fieldAcres: number;
  readonly zones: ReadonlyArray<{
    readonly id: string;
    readonly acres: number;
  }>;
  /** Full-season nutrient totals; null when the crop has no demand profile. */
  readonly totals: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  } | null;
}): {
  readonly qDayByZone: Readonly<Record<string, number>>;
  readonly nutrientQByZone: Readonly<Record<string, number>>;
  readonly qDayMinByZone: Readonly<Record<string, number>>;
  readonly qDayMaxByZone: Readonly<Record<string, number>>;
  readonly weatherByZone: Readonly<Record<string, GridZoneWeatherSummary>>;
  readonly fieldQDay: number;
  readonly closed: number;
  /** Chunk ids this close wrote (the dirty bitset is cleared chunk by chunk). */
  readonly closedChunkIds: readonly number[];
  readonly dayClose: GridDayCloseReceipt | null;
  readonly burn: GridBurnReceipt | undefined;
} {
  const { entry } = input;
  const dirtyChunks = entry.dirty.dirtyList();
  // Per-zone cell index lists (cached on the entry; zones are stable
  // within a run, so the strip walk pays once — not every Night). The key
  // includes the field-acreage and grid geometry so an in-place change to
  // either recomputes cell indices instead of reusing stale ones.
  const zoneKey = [
    input.fieldAcres,
    entry.field.grid.rows,
    entry.field.grid.cols,
    ...input.zones.map((zone) => `${zone.id}:${zone.acres}`),
  ].join('|');
  let zoneCells =
    entry.zoneIndexCacheKey === zoneKey ? entry.zoneIndexCache : null;
  if (zoneCells === null) {
    const strips = zoneStripsForField(
      entry.field,
      input.fieldAcres,
      input.zones,
    );
    const built: Record<string, number[]> = {};
    for (const zone of input.zones) built[zone.id] = [];
    for (const [zoneId, zoneStrips] of Object.entries(strips)) {
      const cells = built[zoneId];
      if (cells === undefined) continue;
      for (const strip of zoneStrips as readonly ZoneStrip[]) {
        for (let rowIndex = 0; rowIndex < strip.rows; rowIndex += 1) {
          const row = strip.startRow + rowIndex;
          for (let colIndex = 0; colIndex < strip.cols; colIndex += 1) {
            const col = strip.startCol + colIndex;
            cells.push(row * entry.field.grid.cols + col);
          }
        }
      }
    }
    zoneCells = built;
    entry.zoneIndexCacheKey = zoneKey;
    entry.zoneIndexCache = built;
  }
  // Burn summary over the same zone cells the roll-up weights, using the
  // shared curve and the same full-season totals the tick passes.
  const burn = burnReceiptForZones({
    field: entry.field,
    zoneCells,
    totals: input.totals,
  });
  // Nutrient means from the day's accumulators (read BEFORE the close
  // zeroes them): the burn-divergence signal for tests + §H readers.
  const nutrientSums: Record<string, number> = {};
  const nutrientCounts: Record<string, number> = {};
  for (const [zoneId, cells] of Object.entries(zoneCells)) {
    let sum = 0;
    for (const cellIndex of cells) {
      const acc = entry.field.runningDayQ.nutrient[cellIndex] ?? 0;
      const cellTickWeight = entry.field.tickWeight[cellIndex] ?? 0;
      sum += cellTickWeight > 1e-9 ? acc / cellTickWeight : 1;
    }
    nutrientSums[zoneId] = sum;
    nutrientCounts[zoneId] = cells.length;
  }
  const runningWater = {
    water: 0,
    nutrient: 0,
    thermal: 0,
    thermalUnweighted: 0,
    pest: 0,
    physical: 0,
    management: 0,
  };
  const runningWeight = { plain: 0, thermal: 0, thermalCount: 0 };
  const channelSums: Record<string, number> = {};
  const zoneOfCell = new Map<number, string>();
  for (const [zoneId, cells] of Object.entries(zoneCells)) {
    for (const cellIndex of cells) zoneOfCell.set(cellIndex, zoneId);
  }
  const zoneChannelSums: Record<string, Record<string, number>> = {};
  const zoneChannelCounts: Record<string, number> = {};
  const sampledCells: GridDayCloseCell[] = [];
  let closedCells = 0;
  let thermalFallbackCells = 0;
  let gddWeight = 0;
  for (const chunkId of dirtyChunks) {
    for (const cellIndex of cellsOfChunk(entry.field.grid, chunkId)) {
      runningWater.water = entry.field.runningDayQ.water[cellIndex] ?? 0;
      runningWater.nutrient = entry.field.runningDayQ.nutrient[cellIndex] ?? 0;
      runningWater.thermal = entry.field.runningDayQ.thermal[cellIndex] ?? 0;
      runningWater.thermalUnweighted = entry.thermalUnweighted[cellIndex] ?? 0;
      runningWater.pest = entry.field.runningDayQ.pest[cellIndex] ?? 0;
      runningWater.physical = entry.field.runningDayQ.physical[cellIndex] ?? 0;
      runningWater.management =
        entry.field.runningDayQ.management[cellIndex] ?? 0;
      runningWeight.plain = entry.field.tickWeight[cellIndex] ?? 0;
      runningWeight.thermal = entry.field.tickWeightThermal[cellIndex] ?? 0;
      runningWeight.thermalCount = entry.thermalCount[cellIndex] ?? 0;
      // No samples: leave q_day from the last real close instead of
      // collapsing it to 0 (a zero-weight chunk is unworked, not failed).
      if (runningWeight.plain <= 0 && runningWeight.thermalCount <= 0) continue;
      const qDay = closeDayCell(
        runningWater,
        runningWeight,
        DEFAULT_SENSITIVITIES,
      );
      entry.field.qDay[cellIndex] = qDay;
      const plainW = Math.max(1e-9, runningWeight.plain);
      const cellMeans: Record<string, number> = {};
      for (const channel of QUALITY_CHANNELS) {
        const mean = clampQuality(
          qualityChannelMean(channel, runningWater, runningWeight, plainW),
        );
        cellMeans[channel] = mean;
        channelSums[channel] = (channelSums[channel] ?? 0) + mean;
      }
      const thermalFallback = thermalFallbackUsed(runningWeight);
      if (thermalFallback) thermalFallbackCells += 1;
      gddWeight += runningWeight.thermal;
      closedCells += 1;
      const zoneId = zoneOfCell.get(cellIndex);
      if (zoneId !== undefined) {
        let sums = zoneChannelSums[zoneId];
        if (sums === undefined) {
          sums = {};
          zoneChannelSums[zoneId] = sums;
        }
        for (const channel of QUALITY_CHANNELS) {
          sums[channel] = (sums[channel] ?? 0) + (cellMeans[channel] ?? 0);
        }
        zoneChannelCounts[zoneId] = (zoneChannelCounts[zoneId] ?? 0) + 1;
      }
      if (sampledCells.length < GRID_DAY_CLOSE_SAMPLES) {
        sampledCells.push({
          cellIndex,
          qDay,
          thermalFallback,
          channels: cellMeans,
        });
      }
      entry.field.runningDayQ.water[cellIndex] = 0;
      entry.field.runningDayQ.nutrient[cellIndex] = 0;
      entry.field.runningDayQ.thermal[cellIndex] = 0;
      entry.field.runningDayQ.pest[cellIndex] = 0;
      entry.field.runningDayQ.physical[cellIndex] = 0;
      entry.field.runningDayQ.management[cellIndex] = 0;
      entry.field.tickWeight[cellIndex] = 0;
      entry.field.tickWeightThermal[cellIndex] = 0;
      entry.thermalUnweighted[cellIndex] = 0;
      entry.thermalCount[cellIndex] = 0;
    }
    entry.dirty.clear(chunkId);
  }
  const cellsByZone: Record<string, readonly number[]> = {};
  const zoneAcres: Record<string, number> = {};
  const qDayMinByZone: Record<string, number> = {};
  const qDayMaxByZone: Record<string, number> = {};
  for (const zone of input.zones) {
    const cells = zoneCells[zone.id] ?? [];
    const values = cells.map((cellIndex) => entry.field.qDay[cellIndex] ?? 0);
    cellsByZone[zone.id] = values;
    zoneAcres[zone.id] = zone.acres;
    qDayMinByZone[zone.id] = values.length === 0 ? 1 : Math.min(...values);
    qDayMaxByZone[zone.id] = values.length === 0 ? 1 : Math.max(...values);
  }
  const rollup = qDayRollup({ cellsByZone, zoneAcres });
  const nutrientQByZone: Record<string, number> = {};
  for (const [zoneId, sum] of Object.entries(nutrientSums)) {
    const count = nutrientCounts[zoneId] ?? 0;
    nutrientQByZone[zoneId] = count === 0 ? 1 : sum / count;
  }
  const weatherByZone: Record<string, GridZoneWeatherSummary> = {};
  for (const [zoneId, accumulator] of Object.entries(entry.weatherByZone)) {
    weatherByZone[zoneId] = finalizeZoneWeather(accumulator);
  }
  entry.weatherByZone = {};
  const channelsByZone: Record<string, Record<string, number>> = {};
  for (const zone of input.zones) {
    const count = zoneChannelCounts[zone.id] ?? 0;
    if (count === 0) continue;
    const sums = zoneChannelSums[zone.id] ?? {};
    channelsByZone[zone.id] = Object.fromEntries(
      QUALITY_CHANNELS.map((channel) => [
        channel,
        (sums[channel] ?? 0) / count,
      ]),
    );
  }
  const dayClose: GridDayCloseReceipt | null =
    closedCells === 0
      ? null
      : {
          cellsClosed: closedCells,
          channels: QUALITY_CHANNELS.map((id) => ({
            id,
            mean: (channelSums[id] ?? 0) / closedCells,
          })),
          channelsByZone,
          thermalFallbackCells,
          gddWeight,
          zeroGdd: gddWeight <= 1e-9,
          etMm: entry.waterEtMm,
          precipMm: entry.waterPrecipMm,
          sampledCells,
        };
  entry.waterEtMm = 0;
  entry.waterPrecipMm = 0;
  return {
    qDayByZone: rollup.byZone,
    nutrientQByZone,
    qDayMinByZone,
    qDayMaxByZone,
    weatherByZone,
    fieldQDay: rollup.field,
    closed: dirtyChunks.length,
    closedChunkIds: dirtyChunks,
    dayClose,
    burn,
  };
}

// @lat: [[spatial-internals#Spatial internals#Shards and reference close]]
/** Reduction-parity summary for one field's interleaved layer raster. */
export interface GridShardParitySummary {
  readonly shardCount: number;
  readonly syncValue: number;
  readonly shardedValue: number;
  readonly syncChecksum: number;
  readonly shardedChecksum: number;
  readonly bitIdentical: boolean;
  readonly checksumIdentical: boolean;
  readonly pass: boolean;
  readonly syncDigest: string;
  readonly shardedDigest: string;
  readonly syncWorkers: number;
  readonly shardedWorkers: number;
  readonly syncFallback: boolean;
  readonly shardedFallback: boolean;
}

/**
 * Compares the single-threaded reference reduction against the inline sharded
 * reduction over the field's live layers. The layers are interleaved into one
 * raster of `cells * LAYER_NAMES.length` floats and passed with `layers` set to
 * that stride, which is the shape `gridShardSum`/`referenceNightClose` expect.
 */
export function gridShardParityForEntry(
  entry: GridFieldEntry,
  fieldId: string,
): GridShardParitySummary {
  const layers = LAYER_NAMES.length;
  const cells = entry.field.grid.cells;
  const raster = new Float32Array(cells * layers);
  for (let layerIndex = 0; layerIndex < layers; layerIndex += 1) {
    const name = LAYER_NAMES[layerIndex];
    if (name === undefined) continue;
    const source = entry.field.layers[name];
    for (let cellIndex = 0; cellIndex < cells; cellIndex += 1) {
      raster[cellIndex * layers + layerIndex] = source[cellIndex] ?? 0;
    }
  }
  const parityInput = {
    rasters: [raster],
    layers,
    herd: new Float64Array(0),
    cellsPerField: cells,
    fieldIds: [fieldId],
  };
  const sync = nightCloseSync(parityInput);
  const sharded = nightCloseShardedInline({
    ...parityInput,
    shardCount: GRID_SHARD_PARITY_SHARD_COUNT,
  });
  const syncChecksum = checksumScalar(sync.value);
  const shardedChecksum = checksumScalar(sharded.value);
  const checksumIdentical = syncChecksum === shardedChecksum;
  // Partial sums merge with a different float association than the sequential
  // reference, so exact bits are informative only; the canonical 6dp checksum
  // is the comparison that decides parity.
  return {
    shardCount: GRID_SHARD_PARITY_SHARD_COUNT,
    syncValue: sync.value,
    shardedValue: sharded.value,
    syncChecksum,
    shardedChecksum,
    bitIdentical: Object.is(sync.value, sharded.value),
    checksumIdentical,
    pass: checksumIdentical,
    syncDigest: hashF32([sync.value]),
    shardedDigest: hashF32([sharded.value]),
    syncWorkers: sync.workers,
    shardedWorkers: sharded.workers,
    syncFallback: sync.fallback,
    shardedFallback: sharded.fallback,
  };
}

// @lat: [[spatial-internals#Spatial internals#Shards and reference close]]
/**
 * Builds the shard-parity notice for a live field. With `failClosed` set
 * (the live tick path), a checksum divergence throws instead of continuing
 * silently: the sharded path must agree with the reference or the run stops.
 */
export function shardParityNoticeForEntry(
  entry: GridFieldEntry,
  fieldId: string,
  clock: SimClock,
  options: { readonly failClosed?: boolean } = {},
): NoticeState {
  const parity = gridShardParityForEntry(entry, fieldId);
  if (options.failClosed === true && !parity.checksumIdentical) {
    throw new Error(
      `grid shard parity diverges for ${fieldId} at ${parity.shardCount} shards: sync ${parity.syncChecksum} vs sharded ${parity.shardedChecksum}`,
    );
  }
  return {
    id: `NOTICE-GRID-SHARD-PARITY-${fieldId}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: GRID_SHARD_PARITY_NOTICE_CODE,
    message: `grid reduction parity ${parity.checksumIdentical ? 'holds' : 'diverges'} at ${parity.shardCount} shards (sync ${parity.syncValue}, sharded ${parity.shardedValue})`,
    metadata: {
      bitIdentical: parity.bitIdentical,
      checksumIdentical: parity.checksumIdentical,
      shardCount: parity.shardCount,
      syncWorkers: parity.syncWorkers,
      shardedWorkers: parity.shardedWorkers,
      syncFallback: parity.syncFallback,
      shardedFallback: parity.shardedFallback,
      syncValue: parity.syncValue,
      shardedValue: parity.shardedValue,
      syncChecksum: parity.syncChecksum,
      shardedChecksum: parity.shardedChecksum,
      syncDigest: parity.syncDigest,
      shardedDigest: parity.shardedDigest,
    },
  };
}

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Runs the grid step for one tick (the §B insertion: after scheduler,
 * before livestock). Returns the input state by reference when disabled
 * (no gridded field) so a field-less state stays bit-identical.
 * Every phase updates dirty chunks; Night then closes `q_day` for cropped
 * chunks. LOD downgrades append one `GRID_LOD_DOWNGRADE` notice each.
 */
export function applyGridTickToState(
  state: FarmState,
  seed: string,
  clock: SimClock,
  options: {
    readonly maxGridMB?: number;
    readonly world?: GridWorld;
    readonly strictLODEnforcementEnabled?: boolean;
    readonly shardParityCheckEnabled?: boolean;
  } = {},
): FarmState {
  if (!gridTickEnabled(state)) return state;
  const enableReservedKernels = reservedRasterKernelsEnabled(state.runConfig);
  const strictLODEnforcementEnabled =
    strictLODEnforcementEnabledFor(state.runConfig) ||
    options.strictLODEnforcementEnabled === true;
  const shardParityCheckEnabled =
    shardParityCheckEnabledFor(state.runConfig) ||
    options.shardParityCheckEnabled === true;
  const microclimateGridCouplingEnabled = microclimateGridCouplingEnabledFor(
    state.runConfig,
  );
  const maxGridMB = options.maxGridMB ?? DEFAULT_MAX_GRID_MB;
  const notices: NoticeState[] = [];
  const stats: GridFieldStats[] = [];
  let rasterChanged = false;
  const qualityFields: Record<string, GridQualityField> = {
    ...(state.gridQuality?.fields ?? {}),
  };
  for (const field of state.fields) {
    if (field.gridRef === undefined || field.zones === undefined) continue;
    const cellM = field.gridRef.cellM;
    if (cellM !== 1 && cellM !== 5 && cellM !== 10) continue;
    // A field can carry its own LOD ceiling (configured through
    // `configure_field_grid`); the run-wide default applies otherwise.
    const fieldMaxGridMB = field.gridMaxMB ?? maxGridMB;
    const entry = ensureFieldGrid({
      seed,
      fieldId: field.id,
      widthM: field.widthM,
      lengthM: field.lengthM,
      requestedCellM: cellM,
      soils: allocSoilsForField(field),
      maxGridMB: fieldMaxGridMB,
      strictLODEnforcementEnabled,
      ...(options.world === undefined ? {} : { world: options.world }),
    });
    if (entry.lodWarning !== null) {
      entry.lodWarned = true;
      const noticeId = `NOTICE-GRID-LOD-${field.id}`;
      const briefingWarning =
        entry.lodDecision === undefined
          ? entry.lodWarning
          : lodBriefingWarning(entry.lodDecision);
      if (
        briefingWarning !== null &&
        !state.notices.some((notice) => notice.id === noticeId) &&
        !notices.some((notice) => notice.id === noticeId)
      ) {
        notices.push({
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: GRID_LOD_NOTICE_CODE,
          message: briefingWarning,
        });
      }
    }
    if (shardParityCheckEnabled) {
      const notice = shardParityNoticeForEntry(entry, field.id, clock, {
        failClosed: true,
      });
      if (
        !state.notices.some((candidate) => candidate.id === notice.id) &&
        !notices.some((candidate) => candidate.id === notice.id)
      ) {
        notices.push(notice);
      }
    }
    const profile = fieldWeatherProfileForField(field);
    const local = weatherForField({
      seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: clock.yearIndex,
      day: clock.day,
      fieldId: field.id,
      profile,
    });
    const dirtyChunkIds = entry.dirty.dirtyList();
    const dirtyBefore = dirtyChunkIds.length;
    // One kernel slice over every dirty chunk. Each phase is a quarter of the
    // day, including Night, which then closes (or resets) the same chunks.
    const runCellKernels = (): boolean => {
      if (entry.dirty.dirtyCount === 0) return false;
      const activeCrop = activeCropForField(field);
      const totals =
        activeCrop === null
          ? null
          : nutrientTotalsForStand(
              activeCrop.cropId,
              activeCrop.yieldPotentialPerAcre,
              activeCrop.yieldUnit,
            );
      const hailActive = isEventActive(state.events, 'hail', clock.ticks);
      const hailSeverity = activeEventSeverity(
        state.events,
        'hail',
        clock.ticks,
      );
      return updateDirtyChunks({
        entry,
        field,
        seed,
        clock,
        dayPrecipMm: local.precipMm,
        dayEt0Mm: local.et0Mm,
        dayTMinC: local.tMinC,
        dayTMaxC: local.tMaxC,
        isWetDay: local.isWetDay === true,
        windMs: local.windMs,
        windDirectionDeg: local.windDirectionDeg,
        hailActive,
        ...(hailSeverity === undefined
          ? {}
          : { hailRegionalIntensity: HAIL_EVENT_INTENSITY[hailSeverity] ?? 1 }),
        fieldId: field.id,
        cropId: activeCrop?.cropId ?? null,
        ...(activeCrop?.stage === undefined
          ? {}
          : { cropStage: activeCrop.stage }),
        baseTempC: activeCrop?.baseTempC ?? 10,
        upperTempC: activeCrop?.upperTempC ?? 32,
        gddTarget: activeCrop?.gddTarget ?? 1425,
        totals,
        enableReservedKernels,
        ...(microclimateGridCouplingEnabled
          ? {
              microclimateLocationM: profile.locationM,
              microclimateHailRiskMultiplier: profile.hailRiskMultiplier,
              microclimateFrostPocketOffsetC: profile.frostPocketOffsetC,
              microclimateRelativeElevationM: profile.relativeElevationM,
            }
          : {}),
      });
    };
    if (clock.phase === 'night') {
      // Zone commits since the last tick land before the close so the burn
      // summary reads them; their chunks are re-marked after the close so the
      // next day's kernels see the applied values.
      const touchedChunks = new Set<number>();
      const nightDeltas = drainZoneCommitDeltas(field.id, options.world, seed);
      if (nightDeltas !== undefined) {
        applyZoneCommitDeltas({
          entry,
          field,
          deltas: nightDeltas,
          markDirty: false,
          windMs: local.windMs,
          touchedChunks,
        });
      }
      // The Night quarter is a real fourth slice: water/ET/GDD/nutrient run
      // before the close so a 365-day year applies all 1460 slices, matching
      // the scalar path's four soil updates per day.
      if (runCellKernels()) rasterChanged = true;
      if (isCroppedField(field)) {
        const nightCrop = activeCropForField(field);
        const closed = closeNightChunks({
          entry,
          fieldAcres: field.acres,
          zones: field.zones,
          totals:
            nightCrop === null
              ? null
              : nutrientTotalsForStand(
                  nightCrop.cropId,
                  nightCrop.yieldPotentialPerAcre,
                  nightCrop.yieldUnit,
                ),
        });
        entry.lastNightClosed = {
          yearIndex: clock.yearIndex,
          day: clock.day,
        };
        entry.lastNightClosedChunks = closed.closedChunkIds;
        entry.lastDayClose = closed.dayClose;
        if (closed.closed > 0) refreshChecksum(entry);
        const priorQuality = qualityFields[field.id];
        const sameSeason =
          priorQuality !== undefined &&
          priorQuality.yearIndex === clock.yearIndex;
        const priorDays = sameSeason ? (priorQuality.seasonDays ?? 0) : 0;
        const seasonDays = priorDays + 1;
        const seasonQDay =
          priorDays === 0
            ? closed.fieldQDay
            : ((priorQuality?.seasonQDay ?? priorQuality?.qDay ?? 0) *
                priorDays +
                closed.fieldQDay) /
              seasonDays;
        const priorZoneSeason = sameSeason
          ? (priorQuality?.seasonQDayByZone ?? priorQuality?.qDayByZone ?? {})
          : {};
        const seasonQDayByZone: Record<string, number> = {};
        for (const zoneId of new Set([
          ...Object.keys(priorZoneSeason),
          ...Object.keys(closed.qDayByZone),
        ])) {
          const previous = priorZoneSeason[zoneId];
          const current = closed.qDayByZone[zoneId];
          seasonQDayByZone[zoneId] =
            current === undefined
              ? (previous ?? 1)
              : previous === undefined || priorDays === 0
                ? current
                : (previous * priorDays + current) / seasonDays;
        }
        qualityFields[field.id] = {
          qDay: closed.fieldQDay,
          qDayByZone: closed.qDayByZone,
          yearIndex: clock.yearIndex,
          day: clock.day,
          checksum: entry.checksum,
          ...(closed.burn === undefined ? {} : { burn: closed.burn }),
          seasonQDay,
          seasonQDayByZone,
          seasonDays,
          nutrientQByZone: closed.nutrientQByZone,
          qDayMinByZone: closed.qDayMinByZone,
          qDayMaxByZone: closed.qDayMaxByZone,
          weatherByZone: closed.weatherByZone,
        };
        stats.push({
          fieldId: field.id,
          cellM: entry.cellM,
          lodDegraded: entry.lodWarning !== null,
          phase: clock.phase,
          dirtyBefore,
          dirtyClosed: closed.closed,
          dirtyChunkIds,
          closedChunkIds: closed.closed > 0 ? dirtyChunkIds : [],
          chunks: entry.field.grid.chunks,
          cells: entry.field.grid.cells,
          qDayByZone: closed.qDayByZone,
          nutrientQByZone: closed.nutrientQByZone,
          fieldQDay: closed.fieldQDay,
          checksum: entry.checksum,
          qDayMinByZone: closed.qDayMinByZone,
          qDayMaxByZone: closed.qDayMaxByZone,
          weatherByZone: closed.weatherByZone,
          lastNightClosed: entry.lastNightClosed,
        });
      } else {
        for (const channel of QUALITY_CHANNELS) {
          entry.field.runningDayQ[channel].fill(0);
        }
        entry.field.tickWeight.fill(0);
        entry.field.tickWeightThermal.fill(0);
        entry.thermalUnweighted.fill(0);
        entry.thermalCount.fill(0);
        entry.waterEtMm = 0;
        entry.waterPrecipMm = 0;
        entry.weatherByZone = {};
        entry.lastNightClosedChunks = dirtyChunkIds;
        entry.dirty.clearAll();
        delete qualityFields[field.id];
        stats.push({
          fieldId: field.id,
          cellM: entry.cellM,
          lodDegraded: entry.lodWarning !== null,
          phase: clock.phase,
          dirtyBefore,
          dirtyClosed: 0,
          dirtyChunkIds,
          closedChunkIds: [],
          chunks: entry.field.grid.chunks,
          cells: entry.field.grid.cells,
          qDayByZone: {},
          nutrientQByZone: {},
          fieldQDay: 1,
          checksum: entry.checksum,
          lastNightClosed: entry.lastNightClosed,
        });
      }
      for (const chunkId of touchedChunks) {
        if (chunkId >= 0 && chunkId < entry.field.grid.chunks) {
          entry.dirty.mark(chunkId);
        }
      }
      continue;
    }
    // Union every dirty source: all worked orders, rain, hail and zone
    // commits. Replacing the bitset with one order's coverage dropped the
    // rest and closed unworked chunks to q_day 0 at Night.
    const workedOrders = state.workOrders.filter(
      (order) =>
        order.fieldId === field.id && order.lastProgressTick === clock.ticks,
    );
    for (const workedOrder of workedOrders) {
      const coverageDirtyChunks = workedOrder.coverage?.dirtyChunks;
      if (coverageDirtyChunks === undefined) {
        entry.dirty.markAll();
        continue;
      }
      for (const chunkId of coverageDirtyChunks) {
        if (
          Number.isInteger(chunkId) &&
          chunkId >= 0 &&
          chunkId < entry.field.grid.chunks
        ) {
          entry.dirty.mark(chunkId);
        }
      }
    }
    if (local.precipMm > 0) entry.dirty.markAll();
    if (isEventActive(state.events, 'hail', clock.ticks)) {
      entry.dirty.markAll();
    }
    // Zone commits reach the rasters here so the kernels run over the
    // freshly applied N/P/K/pH/OM/deposit values.
    const tickDeltas = drainZoneCommitDeltas(field.id, options.world, seed);
    if (
      tickDeltas !== undefined &&
      applyZoneCommitDeltas({
        entry,
        field,
        deltas: tickDeltas,
        markDirty: true,
        windMs: local.windMs,
      })
    ) {
      rasterChanged = true;
    }
    if (runCellKernels()) rasterChanged = true;
    // No checksum refresh here: the archive checksum refreshes at the
    // Night close (and inside explicit snapshot calls), so M/A/E ticks
    // never pay the full-raster hash. Reported M/A/E checksums are the
    // last Night-close (or alloc) value.
    stats.push({
      fieldId: field.id,
      cellM: entry.cellM,
      lodDegraded: entry.lodWarning !== null,
      phase: clock.phase,
      dirtyBefore,
      dirtyClosed: 0,
      dirtyChunkIds,
      closedChunkIds: [],
      chunks: entry.field.grid.chunks,
      cells: entry.field.grid.cells,
      qDayByZone: {},
      nutrientQByZone: {},
      fieldQDay: 1,
      checksum: entry.checksum,
      lastNightClosed: entry.lastNightClosed,
    });
  }
  // Memo invalidation follows real raster writes: a clean or Night tick
  // leaves a warmed zone mean valid, so the cache can hit across ticks.
  if (rasterChanged) {
    markRollupDirty(
      options.world?.rollupCache ?? globalRollupCache,
      `tick:${clock.phase}:${clock.day}`,
    );
  }
  lastStats = stats;
  if (options.world !== undefined) options.world.lastStats = stats;
  const gridQuality: GridQualityState = { fields: qualityFields };
  if (notices.length === 0) return { ...state, gridQuality };
  return { ...state, notices: [...state.notices, ...notices], gridQuality };
}

/** Full-season nutrient totals for a stand (null: no demand profile). */
function nutrientTotalsForStand(
  cropId: string,
  yieldPotentialPerAcre: number,
  yieldUnit: string,
): {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
} | null {
  let scale: number;
  try {
    scale = cropNutrientYieldScale({
      cropId,
      yieldPotentialPerAcre,
      yieldUnit,
    });
  } catch (error) {
    recordFallbackWarning({
      code: 'NUTRIENT_SCALE_FALLBACK',
      source: 'engine/spatial/grid-tick.ts',
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
  const nitrogenKgHa = cropPotentialNutrientUptakeKgHa(
    cropId,
    'nitrogen',
    scale,
  );
  const phosphorusKgHa = cropPotentialNutrientUptakeKgHa(
    cropId,
    'phosphorus',
    scale,
  );
  const potassiumKgHa = cropPotentialNutrientUptakeKgHa(
    cropId,
    'potassium',
    scale,
  );
  if (
    nitrogenKgHa === null ||
    phosphorusKgHa === null ||
    potassiumKgHa === null
  )
    return null;
  return { nitrogenKgHa, phosphorusKgHa, potassiumKgHa };
}

/** Field-mean moisture over the whole grid (equivalence probe). */
export function gridMoistureMean(
  seed: string,
  fieldId: string,
  world?: GridWorld,
): number {
  const entry = resolveStore(world).get(storeKey(seed, fieldId));
  if (entry === undefined) throw new RangeError(`no live grid for ${fieldId}`);
  return fieldMean(entry.field, 'moistureMm');
}

/**
 * Estimated live memory for one field grid in MB (LOD input parity). With a
 * resident `FieldGrid`, the exact SoA byte count is used instead of the layer
 * estimate so the LOD guard can verify an already-allocated grid.
 */
export function gridMemoryMBForEstimate(
  cells: number,
  field?: FieldGrid,
): number {
  if (field !== undefined) return gridMemoryBytes(field) / 1_048_576;
  return estimateGridMB(cells, GRID_ESTIMATE_LAYERS);
}

/**
 * Phase-snapshot persist: full `GridSnapshot` record (chunks + dirty bits
 * + archive checksum over all rasters) for one field. JSON-safe; the
 * persistence layer stores these records alongside the phase snapshot.
 * Carries the entry-local unweighted thermal sums/counts so a restored
 * run keeps the exact Night-close fallback behavior (zero-GDD days).
 */
export interface GridTickSnapshot extends GridSnapshot {
  readonly thermalUnweighted: number[];
  readonly thermalCount: number[];
  /** Last Night close recorded for the entry (resume orientation). */
  readonly lastNightClosed?: {
    readonly yearIndex: number;
    readonly day: number;
  } | null;
  /** Chunk ids the last Night close wrote (the Night snapshot's dirty set is empty). */
  readonly lastNightClosedChunks?: readonly number[];
  /** Persistence wire format: per-layer dirty-chunk deltas beside the base. */
  readonly kind?: 'grid-chunk-delta-v1';
  readonly deltas?: readonly GridChunkDelta[];
}

/** Snapshot record plus the seed needed to restore it into a run world. */
export interface GridSnapshotRecord {
  readonly seed: string;
  readonly record: GridTickSnapshot;
  /** Canonical SHA-256 of the stored record, present when read back from a store. */
  readonly recordHash?: string;
}

// @lat: [[spatial-internals#Spatial internals#Grid IO]]
/** Snapshot record for one field grid (extended with thermal fallback). */
export function snapshotFieldGrid(
  seed: string,
  fieldId: string,
  world?: GridWorld,
): GridTickSnapshot {
  const entry = resolveStore(world).get(storeKey(seed, fieldId));
  if (entry === undefined) throw new RangeError(`no live grid for ${fieldId}`);
  const base = snapshotGrid(entry.field, entry.dirty);
  return {
    ...base,
    thermalUnweighted: Array.from(entry.thermalUnweighted),
    thermalCount: Array.from(entry.thermalCount),
    lastNightClosed: entry.lastNightClosed,
    lastNightClosedChunks: [...entry.lastNightClosedChunks],
  };
}

// @lat: [[spatial-internals#Spatial internals#Grid IO]]
/**
 * Allocates every grid-enabled field's raster into a fresh world and
 * snapshots it, so the opening state frame carries a persisted grid baseline
 * (checksum, layer inventory, dirty chunks) before the agent acts.
 */
export function openingGridSnapshots(
  state: FarmState,
  seed: string,
): readonly GridSnapshotRecord[] {
  if (!gridTickEnabled(state)) return [];
  const world = createGridWorld();
  const records: GridSnapshotRecord[] = [];
  for (const field of state.fields) {
    if (field.gridRef === undefined || field.zones === undefined) continue;
    const cellM = field.gridRef.cellM;
    if (cellM !== 1 && cellM !== 5 && cellM !== 10) continue;
    ensureFieldGrid({
      seed,
      fieldId: field.id,
      widthM: field.widthM,
      lengthM: field.lengthM,
      requestedCellM: cellM,
      soils: allocSoilsForField(field),
      maxGridMB: field.gridMaxMB ?? DEFAULT_MAX_GRID_MB,
      strictLODEnforcementEnabled: strictLODEnforcementEnabledFor(
        state.runConfig,
      ),
      world,
    });
    records.push({ seed, record: snapshotFieldGrid(seed, field.id, world) });
  }
  return records;
}

/**
 * Restores a snapshot record into the live store (checksum mismatch throws); dirty
 * bits ride along so no chunk is double-applied or skipped. Older records restore a
 * neutral thermal history. `options.verifyChecksum: false` defers the raster
 * digests to a delta overlay (see `io.ts#restoreGrid`).
 */
export function restoreFieldGrid(
  snapshot: GridSnapshot,
  seed: string,
  world?: GridWorld,
  options: RestoreGridOptions = {},
): GridFieldEntry {
  const { field, dirty } = restoreGrid(snapshot, options);
  const tickSnapshot = snapshot as Partial<GridTickSnapshot>;
  const thermalUnweighted =
    tickSnapshot.thermalUnweighted === undefined
      ? new Float32Array(field.grid.cells)
      : Float32Array.from(tickSnapshot.thermalUnweighted);
  const thermalCount =
    tickSnapshot.thermalCount === undefined
      ? new Float32Array(field.grid.cells)
      : Float32Array.from(tickSnapshot.thermalCount);
  if (
    thermalUnweighted.length !== field.grid.cells ||
    thermalCount.length !== field.grid.cells
  ) {
    throw new RangeError('grid snapshot thermal arrays are mis-sized');
  }
  const store = resolveStore(world);
  const existing = store.get(storeKey(seed, snapshot.fieldId));
  const existingWarning = existing?.lodWarning ?? null;
  const entry: GridFieldEntry = {
    seed,
    field,
    dirty,
    cellM: field.grid.cellM,
    maxGridMB: existing?.maxGridMB ?? DEFAULT_MAX_GRID_MB,
    lodDecision: {
      cellM: field.grid.cellM,
      estCells: field.grid.cells,
      estMB: gridMemoryMBForEstimate(field.grid.cells, field),
      degraded: existingWarning !== null,
      warning: existingWarning,
    },
    lodWarning: existingWarning,
    lodWarned: existing?.lodWarned ?? true,
    lastNightClosed:
      tickSnapshot.lastNightClosed !== undefined
        ? tickSnapshot.lastNightClosed
        : (existing?.lastNightClosed ?? null),
    lastNightClosedChunks:
      tickSnapshot.lastNightClosedChunks !== undefined
        ? [...tickSnapshot.lastNightClosedChunks]
        : (existing?.lastNightClosedChunks ?? []),
    lastDayClose: existing?.lastDayClose ?? null,
    checksum: snapshot.checksum,
    thermalUnweighted,
    thermalCount,
    zoneIndexCacheKey: null,
    zoneIndexCache: null,
    waterEtMm: 0,
    waterPrecipMm: 0,
    weatherByZone: {},
  };
  store.set(storeKey(seed, snapshot.fieldId), entry);
  return entry;
}

/**
 * Phase-snapshot delta over 2-D grid chunks: sorted dirty chunks through the shared
 * deterministic codec, clean chunks skipped, restored by `decodeFieldDelta`.
 */
export interface GridChunkDelta {
  readonly kind: 'grid-chunk-delta-v1';
  readonly fieldId: string;
  readonly layer: LayerName;
  readonly cells: number;
  readonly cellsPerChunk: number;
  /** Raster cell size this delta was cut at (1/5/10 m). */
  readonly cellM?: 1 | 5 | 10;
  /** Sorted dirty grid-chunk ids, aligned with `chunkLens`. */
  readonly gridChunks: readonly number[];
  /** Cell counts per dirty chunk (edge chunks are short), same order. */
  readonly chunkLens: readonly number[];
  readonly delta: GridDelta;
}

/**
 * Packs dirty chunk slices into one compact Float32 vector and runs the
 * shared codec over that vector (one logical chunk). The shared `encodeDelta`
 * assumes uniform chunk spans, so feeding it 2D grid chunk ids directly
 * over-allocates (or underflows) at 5/10 m where edge chunks are short; the
 * explicit `chunkLens` here is the authoritative geometry on restore.
 */
function encodeChunkSlices(
  grid: GridRef,
  data: Readonly<Float32Array>,
  gridChunks: readonly number[],
): {
  readonly chunkLens: readonly number[];
  readonly delta: GridDelta;
} {
  const chunkLens = gridChunks.map((chunkId) => {
    const range = chunkCellRange(grid, chunkId);
    return range.rows * range.cols;
  });
  const total = chunkLens.reduce((sum, len) => sum + len, 0);
  const packed = new Float32Array(total);
  let writeOffset = 0;
  for (const chunkId of gridChunks) {
    for (const cellIndex of cellsOfChunk(grid, chunkId)) {
      packed[writeOffset++] = data[cellIndex] ?? 0;
    }
  }
  const delta =
    total === 0
      ? encodeDelta(packed, [], 1, grid.cellM)
      : encodeDelta(packed, [0], total, grid.cellM);
  return { chunkLens, delta };
}

/** Canonical grid-chunk delta encoder shared by both public entry points. */
function encodeGridChunkDelta(input: {
  readonly grid: GridRef;
  readonly data: Readonly<Float32Array>;
  readonly gridChunks: readonly number[];
  readonly fieldId: string;
  readonly layer: LayerName;
  readonly cells: number;
}): GridChunkDelta {
  const { chunkLens, delta } = encodeChunkSlices(
    input.grid,
    input.data,
    input.gridChunks,
  );
  return {
    kind: 'grid-chunk-delta-v1',
    fieldId: input.fieldId,
    layer: input.layer,
    cells: input.cells,
    cellsPerChunk: delta.chunkCells,
    cellM: input.grid.cellM,
    gridChunks: input.gridChunks,
    chunkLens,
    delta,
  };
}

// @lat: [[spatial-internals#Spatial internals#Delta encoding]]
/** Encodes the dirty grid-chunk slices of one live layer (sorted, deterministic). */
export function encodeFieldDelta(
  seed: string,
  fieldId: string,
  layer: LayerName = 'moistureMm',
  world?: GridWorld,
): GridChunkDelta {
  const entry = resolveStore(world).get(storeKey(seed, fieldId));
  if (entry === undefined) throw new RangeError(`no live grid for ${fieldId}`);
  return encodeGridChunkDelta({
    grid: entry.field.grid,
    data: entry.field.layers[layer],
    gridChunks: entry.dirty.dirtyList(),
    fieldId,
    layer,
    cells: entry.field.grid.cells,
  });
}

/**
 * Same delta wire format from a persisted (full) snapshot record. Used by the
 * persistence layer so `grid-chunk-delta-v1` is the stored representation for
 * every dirty layer, with the base rasters retained only for clean chunks.
 */
export function encodeRecordFieldDelta(
  record: GridSnapshot,
  layer: LayerName,
): GridChunkDelta {
  const grid = createGridRef(
    record.fieldId,
    record.widthM,
    record.heightM,
    record.cellM as 1 | 5 | 10,
  );
  const dirty = new DirtyChunks(grid.chunks);
  dirty.restore(Uint8Array.from(record.dirtyBits));
  const gridChunks = dirty.dirtyList();
  const data = Float32Array.from(record.layers[layer] ?? []);
  if (data.length !== grid.cells) {
    throw new RangeError('snapshot layer is mis-sized for delta encoding');
  }
  return encodeGridChunkDelta({
    grid,
    data,
    gridChunks,
    fieldId: record.fieldId,
    layer,
    cells: grid.cells,
  });
}

/** Restores a raster with a grid-chunk delta (base is not mutated). */
export function decodeFieldDelta(
  base: Float32Array,
  grid: GridRef,
  record: GridChunkDelta,
): Float32Array {
  if (record.kind !== 'grid-chunk-delta-v1') {
    throw new RangeError('delta record kind mismatch');
  }
  if (base.length !== record.cells || base.length !== grid.cells) {
    throw new RangeError('delta base length mismatch');
  }
  if (record.gridChunks.length !== record.chunkLens.length) {
    throw new RangeError('delta chunk/threadbare lens mismatch');
  }
  if (record.cellsPerChunk !== record.delta.chunkCells) {
    throw new RangeError('delta chunk geometry disagrees with its payload');
  }
  if (
    (record.cellM !== undefined && record.cellM !== grid.cellM) ||
    (record.delta.cellM !== undefined && record.delta.cellM !== grid.cellM)
  ) {
    throw new RangeError(
      `delta cellM ${record.cellM ?? record.delta.cellM} does not match grid cellM ${grid.cellM}`,
    );
  }
  let previousChunk = -1;
  for (
    let chunkIndex = 0;
    chunkIndex < record.gridChunks.length;
    chunkIndex += 1
  ) {
    const chunkId = record.gridChunks[chunkIndex] ?? -1;
    const expected = record.chunkLens[chunkIndex] ?? -1;
    if (
      !Number.isInteger(chunkId) ||
      chunkId <= previousChunk ||
      chunkId < 0 ||
      chunkId >= grid.chunks
    ) {
      throw new RangeError('delta chunk ids must be sorted and in range');
    }
    previousChunk = chunkId;
    const range = chunkCellRange(grid, chunkId);
    if (range.rows * range.cols !== expected) {
      throw new RangeError('delta chunk geometry mismatch');
    }
  }
  const total = record.chunkLens.reduce((sum, len) => sum + len, 0);
  const packed = decodeDelta(new Float32Array(total), record.delta);
  const out = new Float32Array(base);
  let writeOffset = 0;
  for (const chunkId of record.gridChunks) {
    for (const cellIndex of cellsOfChunk(grid, chunkId)) {
      out[cellIndex] = packed[writeOffset++] ?? 0;
    }
  }
  return out;
}
