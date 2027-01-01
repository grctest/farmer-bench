# Prompt: The grid-world-isolation farmer

Audit of `prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md` for the
narrow lens: **run-scoped grid worlds keyed by seed and field keep concurrent
sessions' rasters and rollup caches isolated and observable**. Re-derived from
the current tree on 2026-12-29 with fixed seed `1` (`realism_v1`, 1 m grid).

## Verdict

**Audit verdict (2026-12-29): partial pass** — core world and rollup-cache
isolation worked through the public dispatcher path, but cross-session
isolation broke on the live zone-commit delta queue and on `get_grid_status`
telemetry.

**Post-implementation verdict (2026-01-01): pass** — all eight findings (F-01
through F-08) are now implemented and verified. Rasters, rollup caches and
zone-commit deltas are world-scoped end-to-end (scheduler → commit → queue →
drain), `get_grid_status` reports the queried session's own tick stats and
publishes world/cache orientation before the first tick, cache statistics are
fully visible, `cachedFieldRollup`/`staleZoneMean` are wired into the public
grid tool, and a committed short two-session probe plus year-bench telemetry
cover the isolation evidence seam. See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) for per-finding evidence.

What works (probe-backed, original audit):

- `createSession` creates a fresh `GridWorld` (`store`, `rollupCache`, `lastStats`)
  per session; two seed-1 sessions have distinct objects, distinct cache scopes
  (`world-2`/`world-3`), and never touch the module-global `gridStore`
  (probe 1, `dispatcher.ts:443`, `grid-tick.ts:355`).
- Rasters key by `seed::fieldId` inside the per-session `Map`; the same key text
  in two worlds is safe because the maps are separate (probe 1).
- Mutating session A's moisture changes A's `gridLiveChecksum` and leaves B's
  bytes/checksum and both canonical `stateHash` values untouched (probe 1).
- Each world's `rollupCache` warms independently (`hits`/`misses`/`version`
  per world), and the cache key includes scope, grid identity, geometry, strips
  and version — not just field/zone/layer (probe 1,
  `rollup-cache.ts:132-190`).
- A tick's `markRollupDirty` uses `options.world.rollupCache`; session B's
  version did not move when A ticked (probe 1, `grid-tick.ts:1868-1871`).
- Dropping a world releases its cache from the `WeakRef` registry and surviving
  sessions keep ticking independently (probe 3).

Defects found by the audit (all F-01 to F-08 are now implemented and
verified — see [findings-and-fixes.md](findings-and-fixes.md)):

- **F-01 (High):** zone-commit deltas are queued with no world scope from the
  live scheduler path, and `drainZoneCommitDeltas` always drains the global
  queue. A delta queued for one session's field was applied to another
  session's raster (probe 2: mean N `96.03 → 146.09` in the wrong session).
- **F-02 (Medium):** `get_grid_status` reads process-global `lastGridTickStats()`
  rather than `context.gridWorld`, so session A reported another session's last
  tick phase (`grid.ts:97`, probe 1).
- **F-03 (Medium):** `get_grid_status` returns `liveGrid: null` before the first
  phase tick, so no checksum, cache scope, version or bumps are visible while
  the agent is orienting (`grid.ts:55-67`, probe 1).
- **F-04 (Low):** `notifyZoneCommits` bumps every live cache (all sessions plus
  the global singleton), not only the owning world (probe 1).
- **F-05 (Low):** one session's operator telemetry lists every live session's
  cache scope via `liveRollupCacheStats()` (probe 1).
- **F-06 (Low):** `cachedFieldRollup` and `staleZoneMean` are published helpers
  with no production caller (tests only).
- **F-07 (Low):** the committed seed-1 full-year artifact has no grid checksum
  or cache telemetry; no year-scale two-session isolation evidence exists.
- **F-08 (Low):** `get_grid_status` exposes only cache scope/version/bumps,
  hiding hits/misses/entries needed to observe cache independence.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Per-session world/store/cache ownership | Pass | runtime-probed (`--seed 1`) |
| `seed::fieldId` key isolation | Pass (within world) | runtime-probed |
| Raster independence under mutation | Pass | runtime-probed |
| Rollup cache independence | Pass | runtime-probed |
| Tick dirty-signalling scoped to world | Pass | runtime-probed |
| Zone-commit scoping | **Fail** (global queue drained by any world) | runtime-probed |
| `get_grid_status` world telemetry scoping | **Fail** (global `lastStats`) | runtime-probed |
| Pre-first-tick orientation | **Fail** (`liveGrid: null`) | runtime-probed |
| Disposal / GC of a world | Pass | runtime-probed |
| Year-scale isolation evidence | Not present (committed seed-1 artifact lacks spatial evidence; short probes only) | source-verified + probe limitation |

Post-implementation re-check (2026-01-01, current tree):

| Check | Result | Evidence |
|---|---|---|
| Zone-commit scoping (F-01) | Pass | scoped queue + drain; live-path regression tests pass |
| `get_grid_status` world telemetry (F-02) | Pass | `lastGridTickStats(context.gridWorld)`; test passes |
| Pre-first-tick orientation (F-03) | Pass | `allocated:false`, `seed`, `worldScope`, full `cache`; probe shows orientation |
| Owning-world invalidation (F-04) | Pass | `notifyZoneCommits(count, world.rollupCache)`; test passes |
| Per-session telemetry scopes (F-05) | Pass | scopes filtered to own cache; test passes |
| `cachedFieldRollup`/`staleZoneMean` wired (F-06) | Pass | `get_grid_status` `fieldMoistureMm` + `staleZoneMoistureMm` |
| Year-bench spatial telemetry (F-07) | Pass (script) | `tick-bench.ts` emits `gridLiveChecksum`/`rollupCache`; committed probe adds two-session checksums; committed `bench.json` not regenerated |
| Full cache stats in tool (F-08) | Pass | `liveGrid.cache` carries `hits/misses/entries/staleEntries/lastBumpReason` |

## Report contents

- [verification.md](verification.md) — commands, probe outputs, anchor checks, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-world-creation.md](02-world-creation.md)
- [03-key-isolation.md](03-key-isolation.md)
- [04-raster-independence.md](04-raster-independence.md)
- [05-cache-independence.md](05-cache-independence.md)
- [06-dirty-signalling.md](06-dirty-signalling.md)
- [07-disposal.md](07-disposal.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Evidence classes: `runtime-probed` (fixed-seed `--seed 1` dispatcher probes
  plus `bun test` / `parallel-bench.ts`), `source-verified` (line-level code
  and `lat.md` citations), `test-verified` (unit test results).
- Full 365-day live dispatcher years were not run: each simulated day is too
  expensive here (~10 s+ in the seed-1 world). Year-scale claims rely on the
  committed `realism/bench/bench.json` seed-1 artifact plus the short
  interleaved-session probes; the limitation is recorded in
  [verification.md](verification.md).
