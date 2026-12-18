# Findings and fixes — grid-world-isolation farmer

**Verdict: READY-WITH-GAPS.** Per-session worlds/caches are real and the agent-visible
`get_grid_status` carries a live checksum and cache version/bumps. One High finding (process-global
zone-commit delta queue), two Medium observability findings, and five Low hygiene/coverage findings
remain. All findings are **source-verified**; runtime behavior was **not re-probed** (operator
constraint). Each finding cites a live file/symbol chain.

## Severity summary

| Severity | IDs | Count |
|---|---|---|
| High | F1 | 1 |
| Medium | F2, F3 | 2 |
| Low | F4, F5, F6, F7, F8 | 5 |
| **Total** | | **8** |

---

## F1 [High] — Zone-commit raster deltas are process-global; the world-scoped seam is unwired

**File/symbol + live chain:** `src/farmbench/engine/crop-zone-commit.ts#queueZoneRasterDeltas`
(`:1565-1605`) calls `queueZoneCommitDelta(delta)` with **no scope** at `:1590` and `:1599`.
Reached via `writeZonePlots` (`:1634`) ← `applyZoneCompletion` (`:200`) and `applyZoneDECommit`
(`:754`) ← `src/farmbench/engine/scheduler/index.ts:1167` and `:2661`. Destination:
`src/farmbench/engine/spatial/grid-tick.ts#queueZoneCommitDelta` (`:444-467`) writes to the
module-global `pendingZoneCommitDeltas` (`:414`) keyed `${fieldId}::${zoneId}`. Drain:
`grid-tick.ts#drainZoneCommitDeltas` (`:469-491`) always includes the global map (`:475`) and is called
by `applyGridTickToState` at `:1697` and `:1818` with `(field.id, options.world, seed)`. The
world/seed-scoped maps (`pendingZoneCommitDeltasByWorld` `:415-418`, `pendingZoneCommitDeltasBySeed`
`:419-422`, `pendingDeltaMap` `:424-441`) have **no live caller passing a `scope`**.

**Why it is a finding:** with two `--seed 1` sessions on the same field, a zone commit in A queues a
delta into the global map; B's next tick drains it and applies A's N/P/K/pH/OM/spray delta to B's
raster (`applyZoneCommitDeltas`, `:511-595`) and then bumps B's cache (`:1853-1857`). B's
`gridLiveChecksum` changes for a reason outside B — a genuine cross-session raster write. `seed` is
not part of the delta key; equal seeds/field ids share the row.

**Fix (exact):**
1. Add a `scope?: GridWorld | string` parameter to `crop-zone-commit.ts#queueZoneRasterDeltas` and
   `writeZonePlots`, and thread it from `applyZoneCompletion`/`applyZoneDECommit` (add a `scope`
   param there too). Pass the session world from `scheduler/index.ts:1167,2661` (the scheduler
   context already carries run identity; add `gridWorld` to `StandardSystemOptions` as agronomy does).
2. Forward it: `queueZoneCommitDelta(delta, scope)` at `crop-zone-commit.ts:1590,1599`.
3. In `grid-tick.ts#drainZoneCommitDeltas`, when `world`/`seed` is supplied, drain **only** that
   scope's map; make the global `pendingZoneCommitDeltas` a legacy-only fallback for world-less
   callers.
4. Clear the owning scope's map in `resetGridTickStore(world)` (`:373-380`) and in
   `session-snapshot.ts#restoreSessionMutable` (`:141-147`).

---

## F2 [Medium] — `get_grid_status` reads process-global last-tick stats

**File/symbol + live chain:** `src/farmbench/tools/registry/grid.ts#liveGridSummary` calls
`lastGridTickStats()` with **no world argument** at `:96`. `grid-tick.ts#lastGridTickStats(world?)`
(`:329-333`) returns `world?.lastStats ?? lastStats`, so the no-arg form returns the module-global
`lastStats` (`:322`), which `applyGridTickToState` overwrites on every tick (`:1859`) while also
storing the correct per-world copy at `options.world.lastStats = stats` (`:1860`). The tool uses
those global stats for `lod.degraded`, `phase`, `cells`, `chunks`, `dirtyBefore`, `dirtyClosed`,
`fieldQDay`, `qDayByZone` and `tickChecksum` (`grid.ts:105-121`). By contrast the operator view
`src/_elysia/app/src/sessions/observation.ts#spatialView` correctly reads `world.lastStats`
(`:5066`).

**Why it is a finding:** two sessions ticking the same field make B's `get_grid_status` report A's
last tick statistics (LOD/quality/phase/checksum). `entry.checksum` and `liveChecksum` in the same
payload are world-correct, so the row mixes session-private and cross-session values — misleading
isolation evidence.

**Fix:** at `grid.ts:96`, call `lastGridTickStats(world)` (the `world` variable is already in scope at
`:60`). Optionally remove the no-arg global form from tool-facing code entirely.

---

## F3 [Medium] — Spatial telemetry is computed then dropped at the agent-facing status boundary

**File/symbol + live chain:** `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry`
(`:42-52`) returns `{ checksum, rollupCache, scopes }`. It is surfaced via
`dispatcher.ts#sessionOperatorTelemetry` (`:611-663`) with `rollupCache` at `:653` and `spatial`
at `:654`. The only agent-facing consumer is `dispatcher.ts#invokeToolCore:1644-1650`, which calls
`tools/tool-codes.ts#withObservationRounds` (`:111-132`) — that function's type accepts only
`roundsUsed`/`roundsLeft`/`phaseLocks` and attaches only `rounds` and `phaseLocks`. The spatial and
rollupCache fields are discarded. They survive only into attempt manifests (`season/attempt.ts:697`)
and the operator dashboard (`observation.ts#spatialView:5168-5174`).

**Why it is a finding:** the prompt requires "the status payload emitted by dispatcher.ts" to
surface each session's checksum and cache version/bumps so leakage is observable in a seeded run.
The agent playing through tools sees neither in `get_observation`; only `get_grid_status` (and only
after a raster entry exists) provides them.

**Fix:** extend `withObservationRounds` in `tools/tool-codes.ts` to take a `spatial` and
`rollupCache` field (or add `withSpatialTelemetry`) and attach them at `dispatcher.ts:1644-1650`:
`data = withSpatialTelemetry(data, telemetry.spatial, telemetry.rollupCache)`. Keep fields bounded
and advisory (no settlement effect).

---

## F4 [Low] — Zone commits bump every live cache, not the owning world's

**File/symbol + live chain:** `rollup-cache.ts#notifyZoneCommits` (`:210-214`) loops
`liveRollupCaches()` and calls `markRollupDirty` on all caches. Live caller:
`scheduler/index.ts:1182` (`import` at `:66`), inside the scheduler system which holds no session
reference. Test only checks the global cache (`tests/unit/parallel-rollup-cache.test.ts:112-118`).

**Why it is a finding:** A's commit bumps B's `version`/`bumps` and clears B's entries. Values remain
correct (memo-only), but cache telemetry is not session-private, and the stage-6 guarantee ("bump
only the owning world's cache") is violated.

**Fix:** `notifyZoneCommits(committedZoneCount: number, cache?: RollupCache)`: when `cache` is given,
`markRollupDirty(cache, reason)` only; otherwise keep the global fan-out. Add `rollupCache` to the
scheduler system options from `dispatcher.ts#createSession:435-456` and pass it at
`scheduler/index.ts:1182`. Add a two-session regression asserting B's bumps unchanged.

---

## F5 [Low] — WeakRef registry is never pruned; global fallbacks remain

**File/symbol:** `rollup-cache.ts#liveCaches`/`liveRollupCaches` (`:34-39, 60-67`): dead `WeakRef`s
are skipped but never removed, so the array grows with every cache ever created. `grid-tick.ts`
`resolveStore(world)` (`:363-367`) and `applyGridTickToState:1855` still fall back to `gridStore` /
`globalRollupCache` when no world is passed. `resetGridTickStore` has no live caller in `src/`.

**Why it is a finding:** long-lived processes accumulate WeakRef wrappers; a caller that omits
`world` silently shares process state.

**Fix:** prune dead refs inside `liveRollupCaches()` (filter/splice). Require `world` on production
entry points or gate the legacy fallback behind an explicit named option; call `resetGridTickStore`
from a session teardown hook.

---

## F6 [Low] — Orientation is blind until the first raster entry is allocated

**File/symbol:** `tools/registry/grid.ts#liveGridSummary` returns `null` when
`gridEntryFor(context.seed, field.id, world)` is undefined (`:62-63`), so its `cache.scope`/
`checksum` block (`:99-126`) is absent for a fresh session. `observation.ts#spatialView` likewise
returns `undefined` when `byField.size === 0` (`:5161`).

**Why it is a finding:** the agent cannot see which world/cache it owns before it acts (stage 1).

**Fix:** emit a world/cache identity block from `get_grid_status` independent of `liveGridSummary`
(always include scope, seed, `gridLiveChecksum`, `rollupCacheStats`), even with no live entries.

---

## F7 [Low] — Published helpers with no live caller

**File/symbol:** `rollup-cache.ts#cachedFieldRollup` (`:177-194`) and
`rollup-cache.ts#rollupCacheVersion` (`:70-72`) have no `src/` caller (only the unit test).
`grid-tick.ts#resetGridTickStore` (`:373-380`) has no `src/` caller. The lat.md docs additionally
note `pool.ts#verifyNightCloseParity` and `layers.ts#resampleFieldGridToCellM` as exported with no
live caller (`lat.md/spatial-internals.md:33,43`) — outside this lens but the same pattern.

**Why it is a finding:** the prompt's rule: a published function with no caller is a defect to
record, not a passing result.

**Fix:** wire each into a live reader (e.g. `cachedFieldRollup` for a whole-field rollup in
`get_grid_status`; `rollupCacheVersion` in telemetry) or demote to private/test-only exports.

---

## F8 [Low] — Named probes do not exercise world isolation

**File/symbol:** `cli/commands/smoke.ts#runSmokeCommand` (`:31-79`) only advances a clock and prints a
hash; its notice says it does not run farm mechanics (`:74-75`). `scripts/bench/parallel-bench.ts`
imports shard kernels/`nightCloseSync`/LOD/delta codecs (`:14-35`) but not `rollup-cache.ts` or
`createGridWorld`; its rasters are synthetic arrays shared across worker counts (`:133-134,227-258`).
`tests/unit/parallel-rollup-cache.test.ts#two-session world isolation` (`:121-164`) uses **different**
seeds (`:125,131`), direct moisture mutation (`:154-159`) and no zone commit or `get_grid_status`.
No runtime probe was re-executed here.

**Why it is a finding:** the scenario the prompt asks the agent to run (same seed/field, two sessions,
`--seed 1`, `get_grid_status`) has no corresponding probe; a green test/bench run would not detect
F1 or F2.

**Fix:** add a fixed-seed dispatcher regression with two `--seed 1` sessions and a real zone commit;
optionally add `scripts/bench/grid-isolation-bench.ts` that builds two `createGridWorld()` instances
and reports checksums/cache stats.

---

## Resolved since prior audit

Prior report in this folder (historical lead only) listed F1–F5. Re-verification against current
source:

- **Prior F1 (global zone-commit deltas):** infrastructure partially added — `pendingZoneCommitDeltasByWorld`
  (WeakMap), `pendingZoneCommitDeltasBySeed` and `queueZoneCommitDelta(delta, scope?)` now exist —
  **but the only live callers pass no scope** (`crop-zone-commit.ts:1590,1599`), so production still
  uses the global map. **Not resolved in effect** → current F1 (High).
- **Prior F2 (global last-tick stats):** `lastGridTickStats(world?)` and `world.lastStats` now exist
  and the operator dashboard reads the world copy (`observation.ts:5066`) — **but the agent tool
  still calls the no-arg form** (`grid.ts:96`). **Partially resolved; not on the agent surface** →
  current F2 (Medium).
- **Prior F3 (zone commits bump all caches):** `notifyZoneCommits` still fans out to every live
  cache (`rollup-cache.ts:210-214`). **Not resolved** → current F4.
- **Prior F4 (WeakRef registry never pruned):** unchanged. **Not resolved** → current F5.
- **Prior F5 (global store/cache fallback):** unchanged (`grid-tick.ts:363-367,1855`). **Not resolved** →
  current F5.

No prior finding is fully resolved; two have scaffolding that has not been wired into live callers.

## Suspected seams that are not present in this checkout

The prompt asked to verify four suspected dead/advisory seams. Source verification shows:

1. **`createGridWorld` owns `store`/`rollupCache`:** yes — `grid-tick.ts:349-357`; live caller
   `dispatcher.ts#createSession:431` (and replay `grid-snapshots.ts:238`). Not a defect.
2. **`createRollupCache` fresh per world:** yes — default arg in `createGridWorld`; `globalRollupCache`
   is only the no-world fallback (`rollup-cache.ts:202`). Not a defect.
3. **`markRollupDirty` bumps version + clears entries, scoped to passed cache:** yes —
   `rollup-cache.ts:79-85`. Not a defect.
4. **`cachedZoneMean` key field/zone/layer/version only, no world id; no live readers:** **false** —
   key includes `cache.scope` (world id) and per-grid object identity (`rollup-cache.ts:125-145,142`)
   and there is a live reader (`tools/registry/grid.ts#liveGridSummary:69-80`). This suspected seam is
   resolved. (`cachedFieldRollup` still has no live reader → F7.)
5. **`applyGridTickToState` bumps `world.rollupCache` not the singleton:** yes on the tick path —
   `grid-tick.ts:1853-1857` with world supplied by `agronomy.ts:2261-2265`. The separate
   `notifyZoneCommits` fan-out remains (F4).

## Finding-to-stage map

| Finding | Stages | Severity |
|---|---|---|
| F1 | 3, 4, 7, 8 | High |
| F2 | 1, 8 | Medium |
| F3 | 1, 8 | Medium |
| F4 | 5, 6, 8 | Low |
| F5 | 2, 5, 7 | Low |
| F6 | 1, 2 | Low |
| F7 | 5 | Low |
| F8 | 1, 8 | Low |

## Probe / evidence-label note

No `bun test`, `bun scripts/bench/parallel-bench.ts`, or fixed-seed dispatcher probe was executed:
the operator forbade tests and runtime probes. All findings above are derived from **current source**
and committed docs; the prior report in this folder was used only as a historical lead and its
status is re-verified in the "Resolved since prior audit" section.
