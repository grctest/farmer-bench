# Verification

Audit of `prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md`
against the tree as of 2026-12-29. Fixed seed `1`, ruleset `realism_v1`.

## Method

- Read root `README.md` and only the non-test `lat.md` docs named by the
  prompt: `lat.md/engine-support.md#Zones and spatial readers`,
  `lat.md/spatial-internals.md#Cell kernels`,
  `lat.md/spatial-realism.md#Parallel determinism and caching`, plus the
  adjacent `#Shards and reference close` and `#Grid snapshots` sections.
  (`plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` were not read.)
- Traced every helper named by the prompt to its live caller and observable
  effect in `src/`.
- Ran four fixed-seed `--seed 1` probes (`probes/*.ts` → `probes/*.out`).
- Ran the two probe commands named by the prompt plus the rollup-cache unit
  test.

## Evidence classes

- `runtime-probed` — `probes/*.seed1.out`: live dispatcher calls
  (`get_observation`, `get_field_status`, `get_grid_status`,
  `get_management_zones`, `get_nav_breakdown`, `advance_one_day`) and direct
  engine calls (`cachedZoneMean`, `markRollupDirty`, `qDayRollup`,
  `computeNav`, `zoneMean`).
- `source-verified` — `rg` caller scans and file/symbol reads in `src/`.
- `doc-verified` — `lat.md` and root `README.md`.
- `artifact` — `realism/baseline/2026-12-01/baseline.perf.json` (full-year
  grid+zone record). Note it lives under gitignored `/realism`, so it is a
  working-tree artifact, not a committed one.

## Probes

| Probe | Command | Result summary |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | `bun .../probe-01-orientation.seed1.ts` | `realism_v1`, grid on, zones Z-01/Z-02 20 ac; cache version 0 / entries 0; `liveGrid: null` before first tick; no qDay or cache version in observation, field status, management zones |
| `probes/probe-02-cache-coherence.seed1.ts` | `bun .../probe-02-cache-coherence.seed1.ts` | miss→hit (120); mutation without bump masked (120 vs 160); bump v0→v1 clears entries (n=0, stale=1) and recomputes 160; `cachedFieldRollup` = manual 20; `qDayRollup` unaffected by cache poison |
| `probes/probe-03-live-dispatcher-loop.seed1.ts` | `bun .../probe-03-live-dispatcher-loop.seed1.ts` | day 1 qDay 0.974833; warm at version 4 (hits 1, entries 1); forced hail dirty day → version 8, bumps 8, entries 0, staleEntries 1, reason `tick:night:2`; re-read 138.226→135.126 == fresh; qDay 0.969782; NAV 96→20 for qDay 1→0.2 |
| `probes/probe-04-year-scale-evidence.seed1.ts` | `bun .../probe-04-year-scale-evidence.seed1.ts` | `TICKS_PER_CROP_YEAR` = `GRID_TICKS_PER_YEAR` = 1460; full-year artifact 1,460 ticks, grid+zones on, hash `a8713b8e…` |

## Probe commands run

| Command | Outcome |
|---|---|
| `bun run farmbench smoke --seed 1` | exit 0; `kind: m0_noop_clock_smoke` — does not run farm mechanics (cannot exercise the cache) |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 7 pass / 0 fail (incl. 30 s two-session world isolation) |
| `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1` | determinism 0/1/2/4/8 identical (hash `02766485`), p95 1.192 ms (workers=0); wrote `realism/bench/*` (gitignored); does not import `rollup-cache.ts` |
| four `probes/*.seed1.ts` | all exit 0, outputs captured to `probes/*.seed1.out` |

## Source anchors resolved

| Anchor | Present | Exported | Non-test callers in `src/` |
|---|---|---|---|
| `spatial/parallel/rollup-cache.ts#createRollupCache` | yes | yes | 2 (`grid-tick.ts`) |
| `spatial/parallel/rollup-cache.ts#markRollupDirty` | yes | yes | 2 (`grid-tick.ts`) |
| `spatial/parallel/rollup-cache.ts#cachedZoneMean` | yes | yes | 2 (`tools/registry/grid.ts`) |
| `spatial/parallel/rollup-cache.ts#cachedFieldRollup` | yes | yes | **0** |
| `spatial/parallel/rollup-cache.ts#staleZoneMean` | yes | yes | **0** |
| `spatial/parallel/rollup-cache.ts#rollupCacheVersion` | yes | yes | **0** |
| `spatial-nutrients-spray-health.ts#qDayRollup` | yes | yes | 1 file (`grid-tick.ts#closeNightChunks`) |
| `spatial/grid-tick.ts#applyGridTickToState` | yes | yes | 1 file (`agronomy.ts`) |
| `runner/session-commit.ts#sessionSpatialTelemetry` | yes | yes | 1 file (`dispatcher.ts`) |
| `tools/registry/observability.ts#get_field_status` | yes | n/a (registry entry) | no qDay mention |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/engine-support.md#Zones and spatial readers` | yes |
| `lat.md/spatial-internals.md#Cell kernels` | yes |
| `lat.md/spatial-realism.md#Parallel determinism and caching` | yes |

## Limitations

- **No full 365-day live dispatcher year was executed.** A simulated day costs
  roughly 6–10 s here (probe 3: 2 days ≈ 15–20 s), so 365 days is impractical.
  Year-scale evidence rests on source verification plus
  `realism/baseline/2026-12-01/baseline.perf.json` (1,460 ticks, 1 m grid,
  zones enabled, final hash `a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`).
  That artifact lives under gitignored `/realism` and is not a committed file.
- **The rollup cache is never consulted during a headless year.** It is read
  only by `get_grid_status`, so a 365-day simulation without an agent call
  cannot prove cache coherence; probe 3 supplies the live warm→bump→re-read
  evidence instead.
- **`bun scripts/bench/parallel-bench.ts` overwrote the gitignored
  `realism/bench/bench.json`** with a 2-tick synthetic run during this audit;
  that path is generated, not tracked. `realism/baseline/` was not modified.
- **`bun run farmbench smoke --seed 1` is an `m0_noop_clock_smoke`** and runs no
  farm mechanics, so it cannot be used as coherence evidence.
- **`get_grid_status` reads process-global `lastGridTickStats()`** (F3); the
  probes ran one session at a time, so cross-session contamination was not
  reproduced at runtime and is source-verified only.
