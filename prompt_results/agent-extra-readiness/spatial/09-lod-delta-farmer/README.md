# LOD-delta farmer — readiness audit index

Scope: one narrow systems lens — **is LOD coarsening bounded, warned, and replayable?** Verdict: **PASS on the mechanics, PARTIAL on observability**. `decideLOD` is wired into live grid allocation, the `1→5→10` ladder and non-null warning were reproduced, and dirty-chunk deltas round-trip deterministically; but `lodBriefingWarning`/`enforceLOD` have no live caller and the briefing warning reaches notices via a different field, while `computeDirtyChunks` is bench-only.

## Probe setup (all probes actually run)

`PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Realism grid | inline bun `createRun` seed 1, `realism_v1`, `ensureFieldGrid` | `F-001`, 200×809 = 161,800 cells, `GRID_ESTIMATE_LAYERS:27`, `DEFAULT_MAX_GRID_MB:256` |
| LOD ladder | `decideLOD`/`enforceLOD` on `base1mCells` 1e3 / 1e5 / 1e7 | 1m (0.103 MB, no warning); 1m (10.30 MB, no warning); 5m (400,000 cells, 41.20 MB, non-null warning "estimated 1030.0MB exceeds maxGridMB 256MB; cellM 1m → 5m … Fidelity reduced") |
| Delta codec | `computeDirtyChunks`/`encodeDelta`/`decodeDelta` | dirty `[0,6]`, checksum `23441a3e`, order-independent bytes, exact round-trip, base untouched |
| Tests | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass, 0 fail, 8,246 expects |

## Stage documents

1. [Orientation](01-orientation.md) — what the seed-1 briefing shows about `cellM` and LOD.
2. [Memory estimate](02-memory-estimate.md) — `estimateGridMB`, `DEFAULT_MAX_GRID_MB`, live layer count.
3. [Bounded coarsening](03-bounded-coarsening.md) — the `1→5→10` ladder and degraded flag.
4. [Warning reach](04-warning-reach.md) — notice path vs the dead `lodBriefingWarning` helper.
5. [Dirty chunks](05-dirty-chunks.md) — changed-chunk detection and its live/bench callers.
6. [Delta determinism](06-delta-determinism.md) — sorted bytes and checksums.
7. [Round-trip](07-round-trip.md) — restoring a coarsened delta bit-identically.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the seeded probe proves.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Medium** — `lodBriefingWarning` is called only by `enforceLOD`, which has no caller in `src/`, `scripts/`, or `tests/`; the warning agents actually see is `entry.lodWarning` copied directly into a notice (`lod.ts:57-80`, `grid-tick.ts:836-848`).
2. **Medium** — `computeDirtyChunks` (the doc-named dirty-chunk detector) is bench-only; live `GridDelta` encoding uses `DirtyChunks.dirtyList()` (`snapshot-delta.ts:21-45`, `grid-tick.ts:1186-1210`).
3. **Low** — `get_grid_status` shows `liveGrid.cellM/checksum` but no LOD downgrade flag, coarsening ladder, or dirty-chunk count for the current tick (`tools/registry/grid.ts:39-75,143-168`).

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-internals.md#Level of detail:31-37`, `#Delta encoding:39-45`, `lat.md/spatial-realism.md#Grid truth:15-21`, `lat.md/simulation.md#Phase clock:9-15`, `lat.md/tool-domains.md#Registry groups:9-15`.
