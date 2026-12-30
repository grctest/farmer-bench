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
