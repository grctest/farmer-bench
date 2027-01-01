# Findings and fixes

Severity-ranked findings for the grid-world-isolation lens, derived from the
current tree on 2026-12-29 with seed `1` probes. Each finding cites a
file/symbol chain and, where applicable, the observed probe result.

## Summary

| ID | Severity | Finding |
|---|---|---|
| F-01 | **High** | Zone-commit deltas queued by the live scheduler are unscoped; another session that ticks next drains and applies them. |
| F-02 | Medium | `get_grid_status` reads process-global `lastGridTickStats()` instead of the session's world stats. |
| F-03 | Medium | `get_grid_status` returns `liveGrid: null` before the first phase tick, hiding checksum and cache scope/version/bumps during orientation. |
| F-04 | Low | `notifyZoneCommits` bumps every live cache (all sessions and the global singleton), not just the owning world. |
| F-05 | Low | Session operator telemetry exposes every live session's cache scope via `liveRollupCacheStats()`. |
| F-06 | Low | `cachedFieldRollup` and `staleZoneMean` have no production callers. |
| F-07 | Low | No year-scale two-session isolation evidence; the committed seed-1 full-year artifact stores no grid checksum or cache telemetry. |
| F-08 | Low | `get_grid_status` surfaces only cache scope/version/bumps, hiding hits/misses/entries needed to observe cache independence. |

---

## F-01 (High): Unscoped zone-commit deltas leak between worlds

**Claim and trace**

- `src/farmbench/engine/crop-zone-commit.ts#queueZoneRasterDeltas` (lines
  2017–2056) calls `queueZoneCommitDelta(delta)` at lines 2042 and 2051 with
  **no scope argument**.
- Live call chain: `src/farmbench/engine/scheduler/index.ts:1182` (zone
  completion inside the scheduler tick) and `scheduler/index.ts:2678`
  (whole-field fan-out inside the scheduler tick) → `applyZoneDECommit`
  (`crop-zone-commit.ts:1089`) → `writeZonePlots` (`crop-zone-commit.ts:2060`)
  → `queueZoneRasterDeltas`. `applyPenManureZoneSpread`
  (`crop-zone-commit.ts:213–237`) reaches the same `writeZonePlots` path.
- `src/farmbench/engine/spatial/grid-tick.ts#drainZoneCommitDeltas` (line 476)
  unconditionally includes the unscoped map: `const maps = [pendingZoneCommitDeltas]`
  (line 481), then adds the passed world's map only if present. Therefore any
  session's grid tick for a field drains the global unscoped deltas for that
  `fieldId` — even when the tick belongs to `world B`.
- `lat.md/spatial-realism.md#Grid truth` promises run-scoped world truth; the
  per-world store is isolated, but this side queue is not.

**Probe (seed 1, `/tmp/probe-grid-isolation.ts`)**

Two fresh sessions D and E on seed `1` were ticked once, then one unscoped
`queueZoneCommitDelta({ fieldId: "F-001", zoneId: "Z-01", nitrogenKgHa: 100 })`
was queued (matching the live caller's call shape) and only E was ticked:

```text
meanNBefore: d = 96.03122202615066, e = 96.03122202615066
meanNAfter:  d = 96.03122202615066, e = 146.09302671500868
deltaAppliedToE: true, deltaAppliedToD: false
```

E received a delta it did not queue; D did not receive its own.

**Fix**

1. Thread a scope through the commit path: add a `world?: GridWorld` (or
   `seed`) parameter to `applyZoneDECommit` and `queueZoneRasterDeltas`
   (`crop-zone-commit.ts:1089`, `2017`) and pass the scheduler's session world
   from `scheduler/index.ts` (both call sites). Call
   `queueZoneCommitDelta(delta, world)`.
2. In `drainZoneCommitDeltas` (`grid-tick.ts:476–493`), include
   `pendingZoneCommitDeltas` **only** when no world/seed scope is supplied.
   When a world is supplied, drain only that world's map (and the optional
   seed map if it is explicitly scoped to the same session).
3. Add a regression test that exercises the live scheduler call path with two
   worlds sharing a field id and asserts world B's tick does not change world A's
   raster mean.

---

## F-02 (Medium): `get_grid_status` reports another session's tick stats

**Claim and trace**

- `src/farmbench/tools/registry/grid.ts#liveGridSummary` line 97:
  `const stats = lastGridTickStats().find((stat) => stat.fieldId === field.id);`
  It does not pass `context.gridWorld`.
- `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (line 335)
  accepts a world and returns `world.lastStats` when provided; otherwise it
  returns the process-global `lastStats`.
- `applyGridTickToState` writes both (`grid-tick.ts:1873–1874`), so the global
  copy is always the most recently ticked session's stats.
- Live caller: `get_grid_status` invoke (`grid.ts:135–230`), reached from
  `src/farmbench/runner/dispatcher.ts:1586–1590` (tool context includes
  `gridWorld` and `rollupCache`).

**Probe (seed 1)**

Session A ticked through `night`; after another session ticked, calling
`get_grid_status` on A returned `liveGrid.lod.phase = "afternoon"`, which was
the other session's last phase, not A's own (`worldAOwnPhase: "night"`,
`worldBOwnPhase: "night"`, `globalLastPhase: "afternoon"`).

**Fix**

Pass the world: `const stats = lastGridTickStats(context.gridWorld).find(...)`
in `grid.ts:97` (the helper is already world-aware). Also remove or isolate the
global `lastStats` fallback for session calls so a tool cannot accidentally fall
back to it.

---

## F-03 (Medium): No orientation (checksum/cache) before the first tick

**Claim and trace**

- `src/farmbench/tools/registry/grid.ts#liveGridSummary` returns `null` when
  `gridEntryFor(context.seed, field.id, world)` is `undefined` (lines 55–63).
- `createRun`/`createSession` do not allocate field grids; allocation happens
  in `applyGridTickToState` → `ensureFieldGrid` (`grid-tick.ts:1605–1620`).
- The `get_grid_status` payload contains `grid` geometry but no `seed`, cache
  scope, checksum or version when `liveGrid` is `null`.

**Probe (seed 1)**

Immediately after `createSession` (opening Morning phase), `get_grid_status`
returned:

```text
openingLiveGrid: null
openingGridKeys: ["fieldId","grid","liveGrid","activeOrders","dirtyZones","snapshotLayers"]
openingStoreSize: 0
```

The agent cannot verify which world/cache it owns — or compare checksums across
sessions — until it has already ended a phase.

**Fix**

Either (a) allocate the opening field grids in `createSession` (or lazily in
`get_grid_status`) through `ensureFieldGrid` with the session world, or (b)
keep allocation lazy but include deterministic orientation fields in the
payload (`worldScope: context.rollupCache.scope`, `seed`, `cacheVersion`,
`cacheBumps`, `status: "unallocated"`) so a run's identity is visible before
its first tick. (a) is preferable because it also makes the checksum readable.

---

## F-04 (Low): Zone-commit invalidation is global, not owning-world-only

**Claim and trace**

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits`
  (lines 260–265) obtains every live cache from `liveRollupCaches()` and calls
  `markRollupDirty(cache, reason)` on each.
- Live caller: `src/farmbench/engine/scheduler/index.ts:1197` calls
  `notifyZoneCommits(committedZones)` with no world/seed, so a commit in one
  session invalidates all sessions' caches and `globalRollupCache`.
- The docs (`lat.md/spatial-realism.md#Parallel determinism and caching`)
  describe this as intended ("bumps every live world-scoped cache"), and it is
  memo-only, so it cannot change math or hashes. It does, however, defeat the
  prompt's "only the owning world's cache version" criterion and creates
  cross-session cache churn.

**Probe (seed 1)**

After two sessions warmed their caches,
`notifyZoneCommits(1)` bumped both session caches (`bumpsBefore` → `bumpsAfter`
for A and B) and set `lastBumpReason = "zone-commits:1"`.

**Fix**

Add a `world?: GridWorld` parameter to `notifyZoneCommits`; when supplied,
call `markRollupDirty(world.rollupCache, reason)` only. Pass
`context.gridWorld` from the scheduler's zone-commit path. Keep the broadcast
fallback only for unscoped/legacy callers.

---

## F-05 (Low): One session's telemetry enumerates other sessions' cache scopes

**Claim and trace**

- `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry` (lines 42–53)
  returns `scopes: liveRollupCacheStats()` — the process-wide registry from
  `rollup-cache.ts#liveRollupCacheStats` (lines 268–285).
- `sessionOperatorTelemetry` (`dispatcher.ts:624–669`) embeds this in a
  session's status, and `season/attempt.ts:700` records it in attempt manifests.

**Probe (seed 1)**

Session A's telemetry listed scopes `world-6`, `world-3`, `world-2`, `world-1`
from four live sessions.

**Fix**

Return only the session's own cache scope in
`sessionSpatialTelemetry` (`rollupCacheStats(session.gridWorld.rollupCache)` is
already there; drop or rename `scopes`), and expose the global registry only
through a privileged operator function outside the per-session payload.

---

## F-06 (Low): Published cache helpers have no production caller

**Claim and trace**

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup`
  (line 227) is exported and described in
  `lat.md/spatial-realism.md#Parallel determinism and caching`, but only
  `tests/unit/parallel-rollup-cache.test.ts` calls it.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#staleZoneMean`
  (line 198) is exported and has no caller anywhere in `src/` or `tests/`.

**Probe/scan**

`rg -n "cachedFieldRollup\\(|staleZoneMean\\(" src` returned only their
declarations; the sole reader of `cachedZoneMean` is
`src/farmbench/tools/registry/grid.ts:73` (`get_grid_status`).

**Fix**

Wire `cachedFieldRollup` into a field-level readout (scoring/observation or
`get_grid_status`) if the docs promise it as the field rollup reader; otherwise
remove it from the docs and mark it test-only. Delete or document
`staleZoneMean` if no UI/readout consumes the stale generation.

---

## F-07 (Low): No year-scale isolation evidence

**Claim and trace**

- `realism/bench/bench.json` is the committed seed-1 full-year (`ticks: 1460`)
  artifact. It records `finalStateHash`, tick timings and grid night-close
  timings, but no per-world `gridLiveChecksum`, no `rollupCache` scope/version
  and no two-session comparison.
- No committed dispatcher script runs two concurrent 365-day sessions and
  records their checksums/caches. All published isolation tests are short
  (`tests/unit/parallel-rollup-cache.test.ts` uses four interleaved phases).

**Fix**

Extend the year bench/report output with `gridLiveChecksum`, cache
scope/version/bumps and a two-session seed-1 interleaved-year probe; write the
result to `realism/bench/` so later audits can compare terminal spatial state
without running a full year.

---

## F-08 (Low): `get_grid_status` hides most cache statistics

**Claim and trace**

- `src/farmbench/tools/registry/grid.ts#liveGridSummary` lines 123–127 returns
  only `{scope, version, bumps}` from `rollupCacheStats(cache)`, even though
  `rollupCacheStats` (`rollup-cache.ts:106–130`) also returns `entries`, `hits`,
  `misses`, `lastBumpReason` and `staleEntries`.
- `sessionSpatialTelemetry` (`session-commit.ts:49`) exposes the full object to
  operator telemetry, but the agent-facing grid tool does not.

**Probe (seed 1)**

`get_grid_status` after a warm showed `cache: { scope: "world-2", version: 5,
bumps: 5 }`; the underlying stats were `hits: 2, misses: 4, entries: 2,
staleEntries: 2`. A cross-session hit would not be visible from the tool payload
except indirectly through version/bumps.

**Fix**

Return the full `rollupCacheStats(cache)` object in `liveGrid.cache` (or add
`hits`, `misses`, `entries`, `staleEntries`, `lastBumpReason`), so an agent or
auditor can distinguish a memo hit from a recompute in a seeded run.

---

## Notes

- The suspected cache-key leak (a shared cache returning another world's zone
  mean) is **not present** in the current key: `zoneKeyFor`
  (`rollup-cache.ts:146–169`) includes `cache.scope`, the grid object identity
  (`gridIdentityFor`, line 132) and the exact strip geometry. The previously
  suspected "field/zone/layer/version only" key has been superseded.
- `markRollupDirty` itself is correctly scoped to the passed cache
  (`rollup-cache.ts:88–103`) and clears `entries` after copying one generation
  into `staleEntries`.
- `createGridWorld` does own its own `store` and `rollupCache`
  (`grid-tick.ts:355–362`); the live caller is
  `src/farmbench/runner/dispatcher.ts:443` inside `createSession`.

---

## Implementation status (2026-01-01)

All findings were cross-checked against the current tree before changes. Several
(F-01 core, F-02, F-04, F-05) had already been fixed in the tree by earlier
audit work; they were re-verified and reinforced with regression tests. The
remaining items (F-03 orientation payload, F-06 wiring, F-07 evidence, F-08
cache stats, and the 07-disposal `resetGridTickStore` residual) were implemented
now.

### F-01 (High) — Zone-commit deltas leak between worlds: **Implemented and verified**

- Pre-existing in tree: `queueZoneCommitDelta(delta, scope?)` with per-world
  `WeakMap` / per-seed scopes; `drainZoneCommitDeltas` only includes the global
  unscoped map when no world is supplied; scheduler call sites pass
  `world ?? seed`; `applyZoneDECommit`/`queueZoneRasterDeltas`/`writeZonePlots`
  thread `scope`.
- Added now: `resetGridTickStore(world)` no longer clears the unscoped/seed
  pending maps or the global `lastStats` when given a world; it clears only that
  world's store, pending map and `lastStats` (`src/farmbench/engine/spatial/grid-tick.ts`).
- Tests: `tests/unit/engine/zone-commit-grid-delta.test.ts` — `a scoped zone
  delta never drains into another session world`, `an unscoped pending delta is
  ignored by a world-scoped tick`, and new `resetGridTickStore(world) keeps other
  worlds pending zone deltas` (6/6 pass).
- Intentional behavior change: scoped resets no longer wipe another world's
  queued deltas.

### F-02 (Medium) — `get_grid_status` reported another session's tick stats: **Implemented and verified**

- Verified fixed: `liveGridSummary` calls `lastGridTickStats(world)`
  (`src/farmbench/tools/registry/grid.ts`).
- Test: `tests/unit/cross-session-cache-isolation.test.ts` — `get_grid_status
  reports the queried session own world tick stats` (pass).

### F-03 (Medium) — No orientation before the first tick: **Implemented and verified**

- Fixed: the pre-allocation preview branch of `liveGridSummary`
  (`src/farmbench/tools/registry/grid.ts`) now publishes `allocated: false`,
  `seed`, `worldScope`, full `cache` stats, `fieldMoistureMm: null` and
  `staleZoneMoistureMm: {}` before any raster exists. The allocated branch also
  publishes `allocated: true`, `seed` and `worldScope`.
- Probe: `bun scripts/bench/grid-isolation-probe.ts --seed 1 --phases 1` shows
  opening `liveGrid` with `allocated:false`, `seed:"1"`, `worldScope:"world-2"`
  and `cache.scope:"world-2"`.
- Test: new `get_grid_status publishes world orientation and full cache
  telemetry before first tick` (pass).
- Intentional behavior change: the payload gains new orientation keys; no
  existing keys were removed.

### F-04 (Low) — Zone-commit invalidation was global: **Implemented and verified**

- Verified fixed: `notifyZoneCommits(committedZones, world?.rollupCache)` in
  `src/farmbench/engine/scheduler/index.ts`, and `notifyZoneCommits` in
  `rollup-cache.ts` invalidates only the supplied cache, broadcasting only when
  no target is given.
- Test: `notifyZoneCommits with a target cache does not bump other live caches`
  (pass).
- Docs: `lat.md/spatial-realism.md#Parallel determinism and caching` updated to
  describe the scoped target behavior.

### F-05 (Low) — Telemetry enumerated other sessions' cache scopes: **Implemented and verified**

- Verified fixed: `sessionSpatialTelemetry` in
  `src/farmbench/runner/session-commit.ts` filters `scopes` to the session's own
  `rollupCache.scope`.
- Test: `session telemetry lists only its own rollup cache scope` (pass).

### F-06 (Low) — `cachedFieldRollup`/`staleZoneMean` had no production caller: **Implemented and verified**

- Fixed: both helpers are now wired into `get_grid_status`'s `liveGridSummary`
  (`src/farmbench/tools/registry/grid.ts`): `fieldMoistureMm` uses
  `cachedFieldRollup`, and `staleZoneMoistureMm` uses `staleZoneMean` per zone.
- Test: new `get_grid_status exposes full cache stats and field/stale rollups
  after a tick` (pass).

### F-07 (Low) — No year-scale spatial isolation evidence: **Implemented and verified (artifact not regenerated)**

- Fixed: `scripts/bench/tick-bench.ts` full-year output now records terminal
  `gridLiveChecksum` and `rollupCache` stats (`globalRollupCache`).
- Added committed short two-session probe:
  `scripts/bench/grid-isolation-probe.ts` (public dispatcher path, seed-1
  default, prints world scopes, checksums before/after an A-only raster
  mutation, and per-world cache stats).
- Probe evidence: `--seed 1 --phases 1` returns `distinctWorlds:true`,
  `distinctCaches:true`, `checksumA:"4fd6d981"`, `checksumB:"4fd6d981"`,
  `checksumAAfterMutation:"382a8ac3"`, `checksumBAfterAOnlyMutation:"4fd6d981"`,
  `aChanged:true`, `bUnchanged:true`, `worldScopeA:"world-2"`,
  `worldScopeB:"world-3"`.
- Artifact note: `realism/bench/bench.json` was **not** regenerated (full-year
  regeneration is out of scope for this task). Existing fields and
  `finalStateHash` comparability are unchanged; after a future `--year` run the
  new `gridLiveChecksum`/`rollupCache` fields will be added alongside them.

### F-08 (Low) — `get_grid_status` hid cache statistics: **Implemented and verified**

- Fixed: `liveGrid.cache` now spreads the full `rollupCacheStats(cache)` object
  (`scope`, `version`, `entries`, `hits`, `misses`, `bumps`, `lastBumpReason`,
  `staleEntries`) in both preview and allocated branches of `liveGridSummary`.
- Tests: both new `get_grid_status` tests assert the full cache shape (pass).

### 07-disposal residual — `resetGridTickStore(world)` cleared shared maps: **Implemented and verified**

- Fixed in `src/farmbench/engine/spatial/grid-tick.ts` as described under F-01.
- Test: `resetGridTickStore(world) keeps other worlds pending zone deltas`
  (pass).

### Verification commands and results

- `bun test tests/unit/cross-session-cache-isolation.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` — 6 pass, 0 fail.
- `bun scripts/bench/grid-isolation-probe.ts --seed 1 --phases 1` — pass
  (values above).
- `bun scripts/bench/tick-bench.ts --ticks 1` — script runs (synthetic mode).
- `bunx biome check` on all touched files — pass after formatting the probe.
- `bun run lat check` — pre-existing 308 repo-wide errors, **0** mentioning
  `spatial-realism` (our doc edit introduced none).
