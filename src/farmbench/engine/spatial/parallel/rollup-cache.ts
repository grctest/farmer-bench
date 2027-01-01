/**
 * Roll-up cache with dirty-version: a pure memo over `zoneMean` /
 * `fieldRollup`, invalidated by an explicit version bump. A cached hit equals
 * a fresh call for the same raster bytes at the same version; bumping only
 * forces recompute and cannot alter hashes. No RNG, wall-clock or `node:` imports.
 */

import {
  type FieldGrid,
  fieldRollup,
  type LayerName,
  type ZoneStrip,
  zoneMean,
  zoneMeanOf,
} from '../layers.ts';

/** Structured rollup cache entry exchanged between rollup cache callers. */
export interface RollupCacheEntry {
  readonly value: number;
  readonly version: number;
}

/** Structured rollup cache exchanged between rollup cache callers. */
export interface RollupCache {
  version: number;
  hits: number;
  misses: number;
  bumps: number;
  lastBumpReason: string | null;
  readonly entries: Map<string, RollupCacheEntry>;
  /**
   * Entries from the generation just invalidated, kept so a readout can show a
   * stale roll-up beside its recomputed value. Bounded to one generation.
   */
  readonly staleEntries: Map<string, RollupCacheEntry>;
  /** World/seed scope; keeps two sessions from sharing stale means. */
  readonly scope: string;
}

let nextCacheScope = 0;
let nextGridIdentity = 0;
/** Weak registry so a zone commit can invalidate every live session cache. */
const liveCaches: WeakRef<RollupCache>[] = [];
/** Process-local identity per `FieldGrid` object (cache key scoping). */
const gridIdentities = new WeakMap<FieldGrid, number>();

// @lat: [[design-decisions#Design decisions#Resource discipline]]
// @lat: [[spatial-realism#Spatial realism#Parallel determinism and caching]]
/** Creates an empty, uniquely scoped roll-up cache at version 0. */
export function createRollupCache(scope?: string): RollupCache {
  nextCacheScope += 1;
  const cache: RollupCache = {
    version: 0,
    hits: 0,
    misses: 0,
    bumps: 0,
    lastBumpReason: null,
    entries: new Map<string, RollupCacheEntry>(),
    staleEntries: new Map<string, RollupCacheEntry>(),
    scope: scope ?? `world-${nextCacheScope}`,
  };
  liveCaches.push(new WeakRef(cache));
  return cache;
}

/** All caches still owned by a live world (plus the global cache). */
function liveRollupCaches(): readonly RollupCache[] {
  const out: RollupCache[] = [];
  // Prune collected caches so the registry does not grow for the process life.
  for (let index = liveCaches.length - 1; index >= 0; index -= 1) {
    const cache = liveCaches[index]?.deref();
    if (cache === undefined) liveCaches.splice(index, 1);
    else out.push(cache);
  }
  return out;
}

/** Current dirty-version of the cache. */
export function rollupCacheVersion(cache: RollupCache): number {
  return cache.version;
}

/**
 * Invalidates every cached mean by bumping the dirty-version. The old
 * generation moves to `staleEntries` (one generation kept for stale-vs-fresh
 * readouts) and is never returned as a hit. Pure memo invalidation - engine
 * state and hashes are untouched.
 */
export function markRollupDirty(cache: RollupCache, reason = 'tick'): number {
  cache.version += 1;
  cache.bumps += 1;
  cache.lastBumpReason = reason;
  // Keep exactly the generation being invalidated so a stale value can be
  // shown beside its recompute; older stale entries are dropped. Consecutive
  // bumps with no intervening read keep the last readable generation.
  if (cache.entries.size > 0) {
    cache.staleEntries.clear();
    for (const [key, entry] of cache.entries) {
      cache.staleEntries.set(key, entry);
    }
  }
  cache.entries.clear();
  return cache.version;
}

/** Cache stats snapshot (tests + bench harness). */
export function rollupCacheStats(cache: RollupCache): {
  readonly version: number;
  readonly entries: number;
  readonly hits: number;
  readonly misses: number;
  readonly bumps: number;
  readonly lastBumpReason: string | null;
  /** Entries retained from the previous generation (stale-vs-fresh readouts). */
  readonly staleEntries: number;
} {
  return {
    version: rollupCacheVersion(cache),
    entries: cache.entries.size,
    hits: cache.hits,
    misses: cache.misses,
    bumps: cache.bumps,
    lastBumpReason: cache.lastBumpReason,
    staleEntries: cache.staleEntries.size,
  };
}

/**
 * Identity of one `FieldGrid` object. Two grids with the same field id and
 * geometry (e.g. two worlds of one scenario) must never share a memo entry,
 * so the key carries the object's process-local identity as well.
 */
function gridIdentityFor(field: FieldGrid): number {
  const existing = gridIdentities.get(field);
  if (existing !== undefined) return existing;
  nextGridIdentity += 1;
  gridIdentities.set(field, nextGridIdentity);
  return nextGridIdentity;
}

/**
 * Key for one cached zone mean at one dirty-version. Carries the grid
 * identity, raster geometry and the strip set it was computed over: a
 * same-version call with different strips, or on another grid of the same
 * field id, must miss instead of returning another geometry's mean.
 */
function zoneKeyFor(
  cache: RollupCache,
  field: FieldGrid,
  zoneId: string,
  layer: LayerName | 'qDay',
  version: number,
  strips: ReadonlyArray<ZoneStrip>,
): string {
  const grid = field.grid;
  const stripKey = strips
    .map((strip) => {
      const { startRow, startCol, rows, cols } = strip;
      return `${startRow}:${startCol}:${rows}:${cols}`;
    })
    .join(',');
  const geometryKey = `${grid.rows}x${grid.cols}@${grid.cellM}`;
  const gridKey = `g${gridIdentityFor(field)}:${grid.fieldId}:${geometryKey}`;
  return [cache.scope, gridKey, zoneId, layer, stripKey, `v${version}`].join(
    '|',
  );
}

/**
 * Cached zone mean. On version match the stored value is returned without
 * rescanning the raster; on miss the mean is recomputed via `zoneMean`
 * and stored. Observability readers (`get_grid_status` zone moisture,
 * nutrient and damage means, and `cachedZoneQDayMean` for the settled
 * quality readout) must call this instead of `zoneMean` directly so a
 * version bump invalidates every cached mean at once.
 *
 * The engine's own field-quality and NAV path (`qDayRollup` →
 * `state.gridQuality` → `zoneCropValues`) reads the raster directly and never
 * consults the cache, so a stale memo can never mask a quality change in NAV;
 * the memo only serves readouts at the current dirty-version.
 */
export function cachedZoneMean(
  cache: RollupCache,
  field: FieldGrid,
  layer: LayerName,
  zoneId: string,
  strips: ReadonlyArray<ZoneStrip>,
): number {
  const key = zoneKeyFor(cache, field, zoneId, layer, cache.version, strips);
  const hit = cache.entries.get(key);
  if (hit !== undefined && hit.version === cache.version) {
    cache.hits += 1;
    return hit.value;
  }
  cache.misses += 1;
  const value = zoneMean(field, layer, strips);
  cache.entries.set(key, { value, version: cache.version });
  return value;
}

/**
 * Cached per-zone mean of the closed day-quality raster (`field.qDay`) at the
 * current dirty-version. `qDay` is a per-cell close raster rather than a named
 * layer, so `cachedZoneMean` cannot serve it; this sibling shares the same
 * scope/geometry/version-scoped key space and the same invalidate-on-bump
 * contract. A dirty Night close clears entries, so this recomputes from the
 * freshly closed cells instead of returning a pre-close mean.
 */
export function cachedZoneQDayMean(
  cache: RollupCache,
  field: FieldGrid,
  zoneId: string,
  strips: ReadonlyArray<ZoneStrip>,
): number {
  const key = zoneKeyFor(cache, field, zoneId, 'qDay', cache.version, strips);
  const hit = cache.entries.get(key);
  if (hit !== undefined && hit.version === cache.version) {
    cache.hits += 1;
    return hit.value;
  }
  cache.misses += 1;
  const value = zoneMeanOf(
    field.qDay,
    field.grid.rows,
    field.grid.cols,
    strips,
  );
  cache.entries.set(key, { value, version: cache.version });
  return value;
}

/**
 * The value one zone mean held in the generation just invalidated, or
 * undefined when it was never cached. Lets a readout show the stale roll-up
 * beside its recomputed value instead of losing it on the version bump.
 */
export function staleZoneMean(
  cache: RollupCache,
  field: FieldGrid,
  layer: LayerName,
  zoneId: string,
  strips: ReadonlyArray<ZoneStrip>,
): { readonly value: number; readonly version: number } | undefined {
  if (cache.version <= 0) return undefined;
  // Match on the version-free identity so a stale value survives more than
  // one bump; prefer the newest stale generation when several are retained.
  const prefix = zoneKeyFor(cache, field, zoneId, layer, 0, strips).replace(
    /\|v0$/,
    '|',
  );
  let best: RollupCacheEntry | undefined;
  for (const [key, entry] of cache.staleEntries) {
    if (!key.startsWith(prefix)) continue;
    if (best === undefined || entry.version > best.version) best = entry;
  }
  return best === undefined
    ? undefined
    : { value: best.value, version: best.version };
}

/**
 * Cached acres-weighted field roll-up over per-zone cached means. Each
 * zone mean goes through `cachedZoneMean`, so a clean version pays zero
 * rescans; a bumped version recomputes exactly once per zone/layer.
 */
export function cachedFieldRollup(
  cache: RollupCache,
  field: FieldGrid,
  layer: LayerName,
  zones: ReadonlyArray<{
    readonly zoneId: string;
    readonly acres: number;
    readonly strips: ReadonlyArray<ZoneStrip>;
  }>,
): number {
  const means = zones.map((zone) =>
    cachedZoneMean(cache, field, layer, zone.zoneId, zone.strips),
  );
  return fieldRollup(
    means,
    zones.map((zone) => zone.acres),
  );
}

/**
 * Module-global roll-up cache for the in-tick scheduler hookup. Memo-only:
 * dropping it (or never bumping it) changes timing, never hashes. Tests
 * prefer explicit `createRollupCache()` instances; the engine uses this
 * singleton so the scheduler hook stays a one-line call.
 */
export const globalRollupCache: RollupCache = createRollupCache();

/**
 * Scheduler hookup (cache-hookup only): call after zone commits land in
 * `runScheduler`'s advance loop. When the ticking world's cache is supplied
 * only that cache is invalidated, so a commit in one session cannot force
 * another session to recompute; the broadcast path remains for unscoped direct
 * engine calls. Memo invalidation advances versions only, never engine math.
 */
export function notifyZoneCommits(
  committedZoneCount: number,
  target?: RollupCache,
): void {
  if (committedZoneCount <= 0) return;
  const reason = `zone-commits:${committedZoneCount}`;
  if (target !== undefined) {
    markRollupDirty(target, reason);
    return;
  }
  for (const cache of liveRollupCaches()) markRollupDirty(cache, reason);
}

/** Live cache stats for every registered scope (operator telemetry seam). */
export function liveRollupCacheStats(): readonly {
  readonly scope: string;
  readonly version: number;
  readonly entries: number;
  readonly hits: number;
  readonly misses: number;
  readonly bumps: number;
}[] {
  return liveRollupCaches().map((cache) => {
    const stats = rollupCacheStats(cache);
    return {
      scope: cache.scope,
      version: stats.version,
      entries: stats.entries,
      hits: stats.hits,
      misses: stats.misses,
      bumps: stats.bumps,
    };
  });
}
