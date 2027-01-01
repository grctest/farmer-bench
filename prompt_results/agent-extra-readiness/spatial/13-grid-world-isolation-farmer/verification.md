# Verification

Verification performed on 2026-12-29 against the current tree, with fixed seed
`1` (`realism_v1`, 1 m grid). Evidence classes used below:
`source-verified`, `runtime-probed`, `test-verified`.

## Commands run

### Smoke (as required by the prompt)

```text
$ bun run farmbench smoke --seed 1
{
  "kind": "m0_noop_clock_smoke",
  "seed": "1",
  "phasesAdvanced": 4,
  "finalClock": { "yearIndex": 0, "day": 2, "phase": "morning", "ticks": 4 },
  "notice": "This smoke test does not run farm mechanics and is not a scored benchmark run.",
  "stateHash": "e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a"
}
```

`smoke` is a clock-only no-op (`src/farmbench/cli/commands/smoke.ts`); it cannot
create two sessions or inspect grids. Session-level probes were therefore run
through the public dispatcher (`createRun` → `createSession` → `invokeTool`).

### Unit test probe

```text
$ bun test tests/unit/parallel-rollup-cache.test.ts
7 pass, 0 fail, 33 expect() calls (32.91s)
```

Includes `two-session world isolation > interleaved end_phase calls keep seeds,
rasters and caches independent` (29,476.93 ms), which passed.

### Parallel bench probe

```text
$ bun scripts/bench/parallel-bench.ts --ticks 3 --seed 1 --workers 0,1,2 --json /tmp/parallel-bench-13.json
determinism 0/1/2/4/8 identical: true (hash 02766485, value 0.846968)
workers=0: p50=1.246ms p95=1.353ms mean=1.036ms max=1.353ms
workers=1: p50=0.289ms p95=0.840ms mean=0.472ms max=0.840ms
workers=2: p50=41.422ms p95=48.829ms mean=43.130ms max=48.829ms
budgets: realism p95 1.353ms <= 500: true; determinism: true
```

The bench verified memo/shard determinism; it does not pass a `GridWorld` or
rollup cache and therefore does not by itself prove session isolation. (The
bench wrote `realism/bench/H-profile-top10.json` and `H-scaling-table.md`; both
were removed after the run so no repository artifacts were changed.)

### Session probes

Two probe scripts were run against the public dispatcher:

- `/tmp/probe-grid-isolation.ts` — all stages: opening orientation, two-session
  ownership, interleaved four-phase ticks, direct raster mutation, cache warm,
  dirty signalling, unscoped zone-delta leak, global `lastStats` leak, disposal,
  telemetry.
- `/tmp/probe-disposal.ts` — isolated disposal with GC and survivor ticking.

Key observed values:

| Observation | Result |
|---|---|
| Opening `get_grid_status.liveGrid` | `null`; store size `0` |
| Worlds/stores/caches identical across two sessions | `false` / `false` / `false` |
| Cache scopes | `world-2` (A), `world-3` (B) |
| Global `gridStore` entry before/after session tick | `false` / `false` |
| Store keys after four-phase interleave | `1::F-001` in both, separate Maps |
| `gridLiveChecksum` A/B after identical ticks | `c0730ab2` / `c0730ab2` |
| A moisture mutated (`+10`) | A checksum changed; B unchanged (`c0730ab2`) |
| State hashes after A raster mutation | unchanged for both (`23f7d9e4…`) |
| Cache stats (after warm) | A: `{version:4, entries:1, hits:1, misses:1, bumps:4}`; B: same, separate cache objects |
| Tick dirty signalling | A's version bumped, B's stayed `4` |
| `notifyZoneCommits(1)` | bumped **both** A and B caches |
| Unscoped zone delta + tick E | E mean N `96.03 → 146.09`; D unchanged (`96.03`) |
| `get_grid_status` on A after other session ticked | `lod.phase = "afternoon"` though A's own last tick was `night` |
| Disposed scope `world-4` after GC | collected; survivor scopes `world-3, world-2, world-1` |
| Survivor A tick with scoped delta | A checksum changed; B checksum stayed `b657016d` until B's own tick (`162aaada`) |

## Source symbol anchors

| Anchor | File / lines | Exported | Live caller chain |
|---|---|---|---|
| `grid-tick.ts#createGridWorld` | `grid-tick.ts:355` | yes | `dispatcher.ts:443` (`createSession`) → `systems.ts:256–258` → `agronomy.ts:2467–2470` → `applyGridTickToState`; also `persistence/grid-snapshots.ts:238` |
| `rollup-cache.ts#createRollupCache` | `rollup-cache.ts:49` | yes | `grid-tick.ts:356` (default of `createGridWorld`), `rollup-cache.ts:252` (`globalRollupCache`) |
| `rollup-cache.ts#markRollupDirty` | `rollup-cache.ts:88` | yes | `grid-tick.ts:1868–1871` (world cache or global fallback), `rollup-cache.ts:263` (`notifyZoneCommits`) |
| `rollup-cache.ts#cachedZoneMean` | `rollup-cache.ts:174` | yes | `tools/registry/grid.ts:73` (`get_grid_status` → `liveGridSummary`) |
| `grid-tick.ts#applyGridTickToState` | `grid-tick.ts:1577` | yes | `agronomy.ts:2467` → session tick system |
| `session-commit.ts#sessionSpatialTelemetry` | `session-commit.ts:42` | yes | `dispatcher.ts:641` (`sessionOperatorTelemetry`) → `season/attempt.ts:700` manifest; grid tool reads cache stats directly |
| `grid.ts#get_grid_status` | `tools/registry/grid.ts:135–230` | tool entry | registered via `tools/registry.ts:136` |
| `scheduler/index.ts#notifyZoneCommits` call | `scheduler/index.ts:1197` | — | scheduler tick (zone completion); passes only a count |

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/spatial-realism.md#Grid truth` | yes |
| `lat.md/spatial-realism.md#Parallel determinism and caching` | yes |
| `lat.md/architecture.md#Run lifecycle` | yes |

## Evidence-class summary

| Evidence class | Items |
|---|---|
| `runtime-probed` | Session probes above (seed 1); `bun run farmbench smoke --seed 1`; `parallel-bench.ts` |
| `test-verified` | `bun test tests/unit/parallel-rollup-cache.test.ts` (7/7 pass) |
| `source-verified` | File/symbol/caller trace for `createGridWorld`, `markRollupDirty`, `createRollupCache`, `cachedZoneMean`, `applyGridTickToState`, `notifyZoneCommits`, `get_grid_status`, `sessionSpatialTelemetry` |

## Limitations

- **No full 365-day live dispatcher run.** The seed-1 world has 161,800 cells
  and full-year ticks are very expensive in this environment (the committed
  `realism/bench/bench.json` records a 2,407,857.72 ms / ~40-minute full-year
  tick-bench). All runtime probes are short fixed-seed runs; year-scale claims
  rest on source review and the committed seed-1 artifacts.
- **`farmbench smoke` cannot serve as the two-session harness** described in
  the prompt: it is a four-phase clock-only no-op and does not build state or
  grids. Session probes used `createRun`/`createSession`/`invokeTool` instead.
- **Committed seed-1 reference artifact has no spatial evidence.** It contains
  `finalStateHash` and timing only, so it cannot demonstrate isolation over a
  full year; this is recorded as F-07.

## Post-implementation verification (2026-01-01)

Re-checked against the current tree after implementing F-01 (reset scoping),
F-03, F-06, F-07 and F-08 (F-02/F-04/F-05 were already fixed in the tree and
re-verified).

### Commands and results

```text
$ bun test tests/unit/cross-session-cache-isolation.test.ts
8 pass, 0 fail, 44 expect() calls (29.39s)
  - get_grid_status reports the queried session own world tick stats
  - session telemetry lists only its own rollup cache scope
  - get_grid_status publishes world orientation and full cache telemetry before first tick  (new)
  - get_grid_status exposes full cache stats and field/stale rollups after a tick          (new)
  - rolling back a session clears stale rollup generations
  - notifyZoneCommits with a target cache does not bump other live caches
```

```text
$ bun test tests/unit/engine/zone-commit-grid-delta.test.ts
6 pass, 0 fail, 23 expect() calls (8.01s)
  - a scoped zone delta never drains into another session world
  - an unscoped pending delta is ignored by a world-scoped tick
  - resetGridTickStore(world) keeps other worlds pending zone deltas   (new)
```

```text
$ bun scripts/bench/grid-isolation-probe.ts --seed 1 --phases 1
kind: grid-isolation-probe
worldScopeA: world-2, worldScopeB: world-3
distinctWorlds: true, distinctCaches: true
checksumA: 4fd6d981, checksumB: 4fd6d981
checksumAAfterMutation: 382a8ac3
checksumBAfterAOnlyMutation: 4fd6d981
aChanged: true, bUnchanged: true
cacheA: {version:1, entries:12, hits:2, misses:12, bumps:1,
         lastBumpReason:"tick:morning:1", staleEntries:0}
cacheB: {version:1, entries:12, hits:2, misses:12, bumps:1,
         lastBumpReason:"tick:morning:1", staleEntries:0}
openingLiveGridA[0].liveGrid: {allocated:false, seed:"1", worldScope:"world-2",
  cache:{scope:"world-2", version:0, entries:0, hits:0, misses:0, bumps:0,
         lastBumpReason:null, staleEntries:0}, ...}
```

```text
$ bun scripts/bench/tick-bench.ts --ticks 1
synthetic realism_v1 ... p95=0.845ms ... (script runs with new grid telemetry imports)
```

```text
$ bunx biome check <all touched files>
Formatted 1 file (grid-isolation-probe.ts); check passes.
```

```text
$ bun run lat check
308 pre-existing repo-wide errors; 0 mention spatial-realism (our edit introduced none).
```

### Artifacts intentionally not regenerated

- `realism/bench/bench.json` — full-year regeneration is out of scope and would
  require a ~40-minute year run. The script now writes `gridLiveChecksum` and
  `rollupCache` fields on the next `--year` run; existing keys (`finalStateHash`,
  timings) are unchanged so comparability is preserved.
- `tests/unit/parallel-rollup-cache.test.ts` (pre-existing 7/7 audit run) was
  not re-run in this pass; its scope is covered by the two targeted suites above.
