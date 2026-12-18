# Stage 8 — Evidence and settlement

**Question.** Does a fixed-seed 365-day year produce observable evidence that coherence
holds, or is the memo never consulted by settlement?

## What works (source-verified)

- A seed-1 season runs 4 × 365 = 1,460 grid slices (`lat.md/spatial-realism.md:23`;
  `grid-tick.ts#GRID_TICKS_PER_YEAR`), and Night close writes settled quality into
  `state.gridQuality` (`grid-tick.ts:1733-1740`). That quality reaches harvest and NAV
  ([06-nav.md](06-nav.md)).
- The session world checksum is a live-byte digest:
  `grid-tick.ts#gridLiveChecksum:295-319` hashes rasters, weights and `qDay`, so a dropped
  zone write or quality close changes it immediately. It is surfaced by
  `runner/session-commit.ts#sessionSpatialTelemetry:48` and the dashboard
  (`src/_elysia/app/src/sessions/observation.ts:5040,5175-5179`).
- `sessionSpatialTelemetry` records the world's cache version, bumps, hits/misses and
  entries (`:49`), plus every live scope (`:50`), into the attempt manifest
  (`src/farmbench/season/attempt.ts:697`) — offline evidence exists for a 365-day run.

## Gaps

- **Neither prescribed runtime probe can show coherence.**
  - `bun run farmbench smoke --seed 1` runs `src/farmbench/cli/commands/smoke.ts#runSmokeCommand:31-79`,
    which only advances a clock four times and emits the notice "This smoke test does not
    run farm mechanics and is not a scored benchmark run." (`:74-75`). It never creates a
    run, grid world or cache, so it cannot show a zone mean, version bump, quality or NAV.
  - `bun scripts/bench/parallel-bench.ts` imports kernel/LOD/shard/delta helpers
    (`parallel-bench.ts:14-35`) and never imports `rollup-cache.ts`; it compares worker
    checksums, not memo invalidation.
  - `bun test tests/unit/parallel-rollup-cache.test.ts` was **not executed** (operator
    constraint). Statically it covers memo recompute/bump (`tests/unit/parallel-rollup-cache.test.ts:52-118`)
    and two-session isolation across `end_phase` (`:121-164`), but has **no** assertion that
    a dirty tick bumps the cache and the next read recomputes, and no NAV delta.
  Per the operator instruction, runtime behavior was not re-probed; all conclusions here
  are static file/symbol evidence.
- **The memo is never consulted by settlement.** `qDayRollup` (`grid-tick.ts:1482`) and
  `gridQualityFactorFor`/`zoneCropValues` read live bytes / `state.gridQuality` directly;
  `cachedFieldRollup` has no caller ([07-live-callers.md](07-live-callers.md)). So a 365-day
  run produces quality and NAV evidence, but not evidence that the *cache* stayed coherent.
- **Agent-visible quality is process-global, not world-scoped.**
  `grid.ts#liveGridSummary:96` calls `lastGridTickStats()` with no world.
  `grid-tick.ts:1859-1860` writes both the module-global `lastStats` (`:322`) and the
  world's `lastStats`, while `lastGridTickStats(world?)` prefers the world's array
  (`:329-333`). In a benchmark with concurrent providers, session A's `get_grid_status`
  can therefore display session B's `fieldQDay`, `qDayByZone`, `dirtyBefore` and LOD phase,
  while A's NAV uses A's own `state.gridQuality`. The agent's field-quality view can
  disagree with its NAV — exactly the failure mode this lens guards against.
- **No bump reason per tick in the agent view.** `lastBumpReason` is computed
  (`rollup-cache.ts:94,102`) but not published by `grid.ts:122-126`; the e2e spec marks
  the missing "Night close bumped the cache" receipt as an accepted gap
  (`ux_playwright/specs/.../16-rollup-cache-coherence-farmer.e2e.ts:89-106`).

## Fix

- Add a seed-1 driver that (a) warms `cachedZoneMean` through `get_grid_status`, (b) runs
  one work/rain tick, (c) asserts version/bumps advanced and the re-read equals a fresh
  `zoneMean`, and (d) after Night close asserts `qDayByZone`/NAV moved and the cache bump
  reason is `tick:night:<day>`. Wire it as a script, not into `smoke` (which is contractually
  a no-op).
- Change `grid.ts#liveGridSummary:96` to `lastGridTickStats(world)`, so field quality
  shown to the agent comes from the session's own tick stats.
- Publish `lastBumpReason`, `hits` and `misses` in `get_grid_status.cache`, and add a
  per-day coherence receipt to the attempt manifest so the 365-day evidence includes a
  pass/fail row rather than just a version number.

**Evidence labels:** source-verified (`smoke.ts:30-79`, `parallel-bench.ts:14-35`,
`grid-tick.ts:322,329-333,1859-1860`, `grid.ts:96`); committed-artifact
(`tests/unit/parallel-rollup-cache.test.ts`, e2e spec lines 89-106). Runtime not re-probed.
