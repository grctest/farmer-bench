# Findings and fixes — rollup cache coherence

**Verdict: READY-WITH-GAPS.** The memo is internally correct (version-scoped keys, bump
clears entries, session-scoped world cache, no engine-math change). But it is **not on the
field-quality/NAV path**, and the two agent-facing surfaces named by the prompt do not
publish the version/quality evidence needed to detect a stale mean. NAV honesty is
preserved by fresh recomputation at Night close, not by cache invalidation.

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live
caller chain; no runtime probe was executed (see evidence discipline in
[README.md](README.md)).

---

## F1 [High] The rollup cache is telemetry-only; the settlement aggregate bypasses it

- **Where / chain:**
  - `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:177-194` —
    definition only; no live caller. `fieldRollup` (`src/farmbench/engine/spatial/layers.ts#fieldRollup:277-293`)
    is likewise reached only from this dead helper and tests.
  - `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:153-170` ←
    `src/farmbench/tools/registry/grid.ts#liveGridSummary:72-79` (`moistureMm`) ←
    `grid.ts#get_grid_status.invoke:145` ← `dispatcher.ts#invokeTool:1537-1556`.
    That is its **only** live reader.
  - The live acres-weighted quality rollup is
    `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1203-1227` ←
    `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:1482` →
    `state.gridQuality` (`:1733-1740`) → `gridQualityFactorFor:274-287` →
    `crop-completion.ts:1429` and `realism/zone-nav.ts#zoneCropValues:34-63` →
    `scoring.ts#cropAssetValues:1462-1499` → NAV.
- **Why:** the documented "memoized zone means / cached field rollup keep field quality and
  NAV honest" is vacuous: a stale memo cannot corrupt NAV, but invalidation also provides
  no protection or speed-up to settlement. An agent cannot use the cache as evidence of
  quality coherence, and a published helper has no caller — both explicitly findings under
  the prompt's rules.
- **Exact fix:**
  1. Either call `cachedFieldRollup(cache, entry.field, <quality layer>, zones)` from
     `grid-tick.ts#closeNightChunks` (and have `gridQualityFactorFor` read the cached
     value), **or** delete `cachedFieldRollup` and amend
     `lat.md/spatial-realism.md:35-37` / `lat.md/tool-plumbing.md:101-107` to state the
     cache is a moisture-only observability memo.
  2. Add `qualitySource: 'direct qDayRollup (bypasses rollup cache)'` to
     `grid.ts#liveGridSummary.lod` so the bypass is labelled to the agent.
- **Evidence:** source-verified — repo-wide grep of all `src/` call sites; committed
  corroboration `ux_playwright/specs/extra-prompts/spatial/16-rollup-cache-coherence-farmer.e2e.ts:143-151`.

---

## F2 [High] Named agent-facing surfaces do not surface zone means, cache version/bumps or field quality

- **Where / chain:**
  - `src/farmbench/tools/registry/observability.ts#getFieldStatus:495-1219` — grep for
    `rollupCache|zoneMean|fieldQuality|qDay` returns **no matches**; its zone rows come from
    `describeManagementZoneSeam:535` and its derived block from `derivedForField:2341-2363`.
  - `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry:42-52` computes
    `rollupCache` (`:49`) and `scopes` (`:50`) →
    `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:611-663` (`:653-654`) →
    `dispatcher.ts:1644-1650` → `src/farmbench/tools/tool-codes.ts#withObservationRounds:111-132`,
    which reads only `roundsUsed`, `roundsLeft`, `phaseLocks`, `phase` and **discards
    `rollupCache` and `spatial`**. The data survives only in `season/attempt.ts:697` and the
    dashboard `src/_elysia/app/src/sessions/observation.ts#spatialView:5024-5180`.
  - `get_grid_status` is the partial substitute: `grid.ts#liveGridSummary:69-80,118-126`
    publishes `zoneMoistureMm`, `cache.{scope,version,bumps}` and
    `lod.{fieldQDay,qDayByZone}`, but not `hits`, `misses`, `entries` or
    `lastBumpReason` even though `rollup-cache.ts#rollupCacheStats:88-104` computes them.
- **Why:** the prompt requires these surfaces "before `end_phase`" so a stale mean is
  visible in a seeded run. The primary field-status read and the dispatcher status payload
  both fail that requirement; the agent cannot observe a miss→hit or a bump reason.
- **Exact fix:**
  1. Add `spatialQuality` to `observability.ts#getFieldStatus`: `qDay`, `qDayByZone` from
     `state.gridQuality.fields[fieldId]` and `rollupCacheStats(context.rollupCache)` when a
     cache is present.
  2. Extend `tool-codes.ts#withObservationRounds` to accept and emit
     `rollupCache` and `spatial` from `SessionOperatorTelemetry` on the `get_observation`
     payload.
  3. In `grid.ts#liveGridSummary.cache`, spread the full `rollupCacheStats(cache)` object.
- **Evidence:** source-verified (grep + caller chains above); committed-artifact e2e spec
  lines 108-127 and 153-161.

---

## F3 [Medium] Night zone-commit deltas write rasters without bumping the cache

- **Where / chain:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`,
  Night branch `:1697-1707`: `applyZoneCommitDeltas` (helper `:511-595`, returns `changed`
  at `:594`) is called with `markDirty: false` and its return ignored; touched chunks are
  re-marked only for the next day (`:1782-1786`). The bump at `:1853-1858` is gated on
  `rasterChanged`, which this path never sets. The queued deltas originate from
  `src/farmbench/engine/crop-zone-commit.ts#queueZoneRasterDeltas:1565-1605` →
  `grid-tick.ts#queueZoneCommitDelta:444-467` → drained unscoped at `:475-490`.
- **Why:** a real raster write (N/P/K/pH/OM/sprayDeposit) can leave a warmed memo stale
  until the next dirty tick. Currently latent: only `moistureMm` is memoized and zone
  deltas do not touch moisture; the scheduler's `notifyZoneCommits`
  (`scheduler/index.ts:1182`) usually bumps the same tick. But the guarantee "every dirty
  tick bumps" is not literally true, and `lat.md/spatial-realism.md:37` overclaims by
  saying "zone-commit deltas landed" always bump.
- **Exact fix:** capture the Night return value —
  `const deltasChanged = applyZoneCommitDeltas({...}); if (deltasChanged) rasterChanged = true;`
  at `grid-tick.ts:1699-1707`. Update `lat.md/spatial-realism.md:37` to match.
- **Evidence:** source-verified (`grid-tick.ts:1697-1707,1853-1858`).

---

## F4 [Medium] Agent-visible field quality is process-global, not world-scoped

- **Where / chain:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:96` calls
  `lastGridTickStats()` with no argument. `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats:329-333`
  then returns the module-global `lastStats` (`:322`), which `applyGridTickToState` writes
  on **every** tick (`:1859`) even when the tick owned a world (`:1860` writes
  `world.lastStats` too). The emitted fields are `lod.fieldQDay`, `lod.qDayByZone`,
  `dirtyBefore`, `dirtyClosed`, `phase` (`grid.ts:105-121`).
- **Why:** with concurrent provider sessions, a session can display another session's
  quality/dirty stats while its NAV comes from its own `state.gridQuality` via
  `zoneCropValues`. The agent's field-quality view can disagree with NAV — the precise
  coherence failure this lens targets.
- **Exact fix:** change `grid.ts:96` to `lastGridTickStats(world)` (the world is already
  resolved at `grid.ts:60`). Optionally stop writing the module-global `lastStats` for
  world-scoped ticks (`grid-tick.ts:1859`) to remove the cross-run channel entirely.
- **Evidence:** source-verified (`grid.ts:60,96`; `grid-tick.ts:322,329-333,1859-1860`).

---

## F5 [Low] Zone commits broadcast invalidation to every live cache

- **Where / chain:** `src/farmbench/engine/scheduler/index.ts:1182` →
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits:210-214` →
  `liveRollupCaches():60-67` → `markRollupDirty` on **all** live caches (`:213`).
- **Why:** one run's D/E commit bumps another run's memo (and its `bumps`/`lastBumpReason`
  telemetry). Values stay correct; hit rates and bump reasons are misleading across
  concurrent providers. Related: cache scopes are process-ordered `world-N`
  (`rollup-cache.ts:34,53`), not run/seed-derived.
- **Exact fix:** pass the committing session's `RollupCache`/`GridWorld` from the
  scheduler advance loop into `notifyZoneCommits` (or scope the WeakRef registry by run
  id/seed) so only the owning cache is bumped.
- **Evidence:** source-verified (`scheduler/index.ts:1182`, `rollup-cache.ts:60-67,210-214`).

---

## F6 [Low] No fixed-seed runtime probe or tick-driven test for coherence

- **Where / chain:**
  - `bun run farmbench smoke --seed 1` → `src/farmbench/cli/commands/smoke.ts#runSmokeCommand:31-79`,
    a no-op clock advance whose own notice says it "does not run farm mechanics"
    (`:74-75`). It creates no run/grid/cache.
  - `bun scripts/bench/parallel-bench.ts:14-35` imports no rollup-cache symbol; it compares
    worker kernel checksums only.
  - `tests/unit/parallel-rollup-cache.test.ts:52-118` tests memo recompute/bump directly;
    `:121-164` interleaves `end_phase` across two sessions but never warms a mean, asserts
    a bump after a dirty tick, or re-reads through a tool, and never asserts a NAV delta.
- **Why:** the 365-day run produces quality and NAV evidence, but nothing proves the memo
  stayed coherent under a real tick. Per operator constraint this audit did not re-probe
  runtime; the conclusion is static.
- **Exact fix:** add a `scripts/` seed-1 driver (not `smoke`) that warms
  `cachedZoneMean` via `get_grid_status`, runs a dirty work/rain tick, asserts
  `version`/`bumps` advanced and re-read equals fresh `zoneMean`, then after Night close
  asserts `qDayByZone` and NAV moved with bump reason `tick:night:<day>`. Add the same
  assertion to `tests/unit/parallel-rollup-cache.test.ts` so it is regression-locked.
- **Evidence:** source-verified (`smoke.ts:30-79`, `parallel-bench.ts:1-35`,
  `tests/unit/parallel-rollup-cache.test.ts:52-164`). Runtime not re-probed.

---

## F7 [Low] Hits/misses and bump reason are computed but not published to the agent

- **Where / chain:** `rollup-cache.ts#rollupCacheStats:88-104` returns `version`, `entries`,
  `hits`, `misses`, `bumps`, `lastBumpReason` → `grid.ts#liveGridSummary:97,122-126`
  publishes only `version` and `bumps`; `dispatcher.ts#withObservationRounds` (via
  `tool-codes.ts:111-132`) publishes neither. The dashboard does publish them
  (`src/_elysia/app/src/sessions/observation.ts:5168-5174`), so the human operator sees
  more than the AI agent.
- **Why:** the agent cannot verify the core claim "one miss then hits at the current
  version", nor see why a version was bumped.
- **Exact fix:** emit the full `rollupCacheStats` shape in `grid.ts#liveGridSummary.cache`
  and in the new `get_field_status.spatialQuality` / `withObservationRounds` payloads.
- **Evidence:** source-verified (`rollup-cache.ts:88-104`, `grid.ts:122-126`,
  `observation.ts:5168-5174`).

---

## Resolved since prior audit

- **Old HIGH-1 "field quality never reaches NAV on the zoned path" — resolved.** Live chain
  `grid-tick.ts:1733-1740` → `realism/zone-nav.ts#zoneCropValues:34-63` →
  `scoring.ts#cropAssetValues:1462-1499`/`:303-310` → NAV, plus
  `crop-completion.ts:1429-1445` for harvest settlement. The e2e spec header at
  `ux_playwright/specs/extra-prompts/spatial/16-rollup-cache-coherence-farmer.e2e.ts:19-31`
  is stale on this point.
- **Old MEDIUM-1 "Night quality writes do not invalidate the cache" — mostly resolved.**
  A Night tick with dirty chunks runs the kernel slice (`grid-tick.ts:1711`) before the
  close, so `rasterChanged` is set and the cache bumps (`:1853-1858`). The residual case is
  Night zone-commit deltas (F3). Current `lat.md/spatial-realism.md:37` now documents the
  raster-change gating; the older `.cache` doc claiming clean/Night ticks always bump is
  superseded.
- **Stale line numbers refreshed.** Prior references such as `grid-tick.ts:1421` (`qDayRollup`)
  and `:1755-1763` (bump) are now `:1482` and `:1853-1858`; every citation above was
  re-derived from current source.
- **Still unresolved from prior audit:** prior F1→F1, F2→F3, F3→F5, F4→F2, F5→F6; all
  re-verified statically. Newly identified: F4 (process-global quality in agent readout)
  and F7 (hits/misses/reason not published).

---

## Verified working (passing results)

- **source-verified** `createRollupCache:44-57` is per-run via `createGridWorld:349-357` ←
  `dispatcher.ts#createSession:431`; fresh cache is version 0 with empty entries.
- **source-verified** `markRollupDirty:79-85` bumps version/bumps, sets reason and clears
  entries; `grid-tick.ts#applyGridTickToState:1853-1858` calls it on the world cache when
  rasters actually changed.
- **source-verified** `cachedZoneMean:153-170` keys include `cache.scope`, grid object
  identity, geometry, zone, layer, strip signature and `v${version}`; a hit requires a
  version match, so no stale mean is returned after a bump.
- **source-verified** `cachedZoneMean`'s single live reader is `grid.ts:72` (moisture), and
  it is world-scoped through `context.gridWorld`/`context.rollupCache` (`dispatcher.ts:1546-1547`).
- **source-verified** `qDayRollup:1203-1227` is acres-weighted and live at
  `grid-tick.ts:1482`; `gridQualityFactorFor:274-287`, `crop-completion.ts:1429`,
  `crop-completion-harvest.ts:658` and `zone-nav.ts#zoneCropValues:34-63` carry quality into
  harvest settlement and NAV.
- **source-verified** `session-snapshot.ts:147` clears the cache on rollback so a reverted
  raster cannot reuse a stale memo.
