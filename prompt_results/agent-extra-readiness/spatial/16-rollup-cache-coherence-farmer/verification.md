# Verification

Audit and implementation of `prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md`
against the tree as of 2027-01-01. Fixed seed `1`, ruleset `realism_v1`.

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
- Ran the two probe commands named by the prompt, the rollup-cache unit test
  and the new regression test, plus a targeted biome check on the touched
  files.

## Evidence classes

- `runtime-probed` — `probes/*.seed1.out`: live dispatcher calls
  (`get_observation`, `get_field_status`, `get_grid_status`,
  `get_management_zones`, `get_zone_detail`, `get_nav_breakdown`,
  `advance_one_day`, `get_observation`) and direct engine calls
  (`cachedZoneMean`, `cachedZoneQDayMean`, `markRollupDirty`, `qDayRollup`,
  `computeNav`, `zoneMean`).
- `source-verified` — `rg` caller scans and file/symbol reads in `src/`.
- `doc-verified` — `lat.md` and root `README.md`.
- `unit-tested` — `tests/unit/engine/rollup-cache-coherence.test.ts` and
  `tests/unit/parallel-rollup-cache.test.ts`.
- `command-probed` — `bun run farmbench smoke --spatial --seed 1` and
  `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1`.

## Probes

| Probe | Command | Result summary |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | `bun .../probe-01-orientation.seed1.ts` | `realism_v1`, grid on, zones Z-01/Z-02 20 ac; cache version 0 / entries 0 / scope `world-2`; `liveGrid` published pre-tick (`allocated: false`, strips, inventory, `closeSkippedReason: "unallocated"`); observation carries `rollupCache` (cache version visible); `get_field_status`/`get_management_zones`/`get_grid_status` mention qDay |
| `probes/probe-02-cache-coherence.seed1.ts` | `bun .../probe-02-cache-coherence.seed1.ts` | miss→hit (120); mutation without bump masked (120 vs 160); bump v0→v1 clears entries (n=0, stale=1) and recomputes 160; `cachedFieldRollup` = manual 20; `qDayRollup` unaffected by cache poison |
| `probes/probe-03-live-dispatcher-loop.seed1.ts` | `bun .../probe-03-live-dispatcher-loop.seed1.ts` | day 1 qDay 0.974717; warm at version 4 (hits 1, entries 1); forced hail dirty day → version 8, bumps 8, entries 0, staleEntries 1, reason `tick:night:2`; re-read 135.752→132.652 == fresh (`coherent: true`); qDay 0.969334; `get_grid_status` cache block + `qDayByZone`; NAV 160000→32000 for qDay 1→0.2 |
| `probes/probe-04-year-scale-evidence.seed1.ts` | `bun .../probe-04-year-scale-evidence.seed1.ts` | `TICKS_PER_CROP_YEAR` = `GRID_TICKS_PER_YEAR` = 1460; 4 ticks/day; no committed full-year artifact on this working tree (`artifactPresent: false`) |

## Probe commands run

| Command | Outcome |
|---|---|
| `bun run farmbench smoke --spatial --seed 1` | exit 0; `kind: zones_smoke`; `cacheCoherence.qDayCacheCoherent: true`, `cacheVersion: 4`, `cacheBumps: 4`, `cachedFieldQDay` 0.974725 (command fails if incoherent) |
| `bun test tests/unit/engine/rollup-cache-coherence.test.ts` | 8 pass / 0 fail (52 expect calls, 10.83 s) |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 7 pass / 0 fail (incl. 30 s two-session world isolation), 51.01 s |
| `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1` | determinism 0/1/2/4/8 identical (hash `0081630f`), p95 1.617 ms (workers=0); `rollup cache coherence (warm v0 -> bump v1, reread coherent): true`; wrote `realism/bench/*` (gitignored) |
| four `probes/*.seed1.ts` | all exit 0, outputs captured to `probes/*.seed1.out` |
| `bunx biome check <10 touched src files>` | 0 errors, 7 pre-existing `noShadow` warnings |
| `lat check` (repo-wide, because `lat.md/spatial-realism.md` was edited) | 309 pre-existing errors repo-wide, none in `spatial-realism.md` |

## Source anchors resolved

| Anchor | Present | Exported | Non-test callers in `src/` |
|---|---|---|---|
| `spatial/parallel/rollup-cache.ts#createRollupCache` | yes | yes | 2 (`grid-tick.ts`) |
| `spatial/parallel/rollup-cache.ts#markRollupDirty` | yes | yes | 2 (`grid-tick.ts`) |
| `spatial/parallel/rollup-cache.ts#cachedZoneMean` | yes | yes | 2 (`tools/registry/grid.ts`) |
| `spatial/parallel/rollup-cache.ts#cachedZoneQDayMean` | yes | yes | 1 (`tools/registry/grid.ts`) |
| `spatial/parallel/rollup-cache.ts#cachedFieldRollup` | yes | yes | 1 (`tools/registry/grid.ts`) |
| `spatial/parallel/rollup-cache.ts#staleZoneMean` | yes | yes | 1 (`tools/registry/grid.ts`) |
| `spatial/parallel/rollup-cache.ts#rollupCacheVersion` | yes | yes | 1 (`rollupCacheStats`) |
| `spatial-nutrients-spray-health.ts#qDayRollup` | yes | yes | 1 file (`grid-tick.ts#closeNightChunks`) |
| `spatial/grid-tick.ts#applyGridTickToState` | yes | yes | 1 file (`agronomy.ts`) |
| `runner/session-commit.ts#sessionSpatialTelemetry` | yes | yes | 1 file (`dispatcher.ts`) |
| `tools/tool-codes.ts#withObservationRounds` | yes | yes | 1 file (`dispatcher.ts`) |
| `tools/registry/observability.ts#get_field_status` | yes | n/a (registry entry) | publishes spatial qDay + zone qDay |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/engine-support.md#Zones and spatial readers` | yes |
| `lat.md/spatial-internals.md#Cell kernels` | yes |
| `lat.md/spatial-realism.md#Parallel determinism and caching` | yes (updated to describe `cachedZoneQDayMean`, the engine-path independence and session-scoped `notifyZoneCommits`) |

## Limitations

- **No full 365-day live dispatcher year was executed.** A simulated day costs
  roughly 6–10 s here (probe 3: 2 days ≈ 30–40 s), so 365 days is impractical.
  Year-scale evidence rests on source verification and the year constants
  (`probe 4`: `TICKS_PER_CROP_YEAR` = `GRID_TICKS_PER_YEAR` = 1,460, 4
  ticks/day). The earlier `realism/baseline/2026-12-01/baseline.perf.json`
  artifact is not present on this working tree (`probe 4`
  `artifactPresent: false`); it lived under gitignored `/realism`.
- **The engine quality/NAV path deliberately bypasses the rollup cache.**
  `qDayRollup` → `state.gridQuality` → `zoneCropValues` reads the raster
  directly, so a stale memo can never mask a quality change. The cache now
  serves two observability readouts (`get_grid_status` moisture + cached qDay
  with a `qDayCacheCoherent` flag) rather than engine math.
- **`bun scripts/bench/parallel-bench.ts` overwrote the gitignored
  `realism/bench/bench.json`** with a 2-tick synthetic run; that path is
  generated, not tracked. `realism/baseline/` was not modified.
- **Probe source files use `any`** for loose tool payloads and fail the
  repo-wide biome style check (pre-existing probe style); the touched `src/`
  files pass with zero errors.
- **`lat check` has 309 pre-existing repo-wide errors** (unrelated doc/test
  sections); none mention `spatial-realism.md`, so the edited section passes.
