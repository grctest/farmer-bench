# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
coherence holds, or is the memo never consulted?

## What the design says

- `lat.md/spatial-internals.md#Cell kernels`: a 365-day year applies all 1,460
  slices before the Night close.
- `lat.md/spatial-realism.md#Parallel determinism and caching`: cache hits are
  memo-only and cannot change engine math or hashes.

## What the code does

- `GRID_TICKS_PER_YEAR` = `TICKS_PER_CROP_YEAR` = 1,460 (4 phases × 365 days).
- The rollup cache is a process-local memo, not part of any hash: `gridLiveChecksum`
  and `stateHash` hash raster/state bytes, not cache counters.
- The cache is only read by the `get_grid_status` tool. A scripted headless
  year that never calls `get_grid_status` never exercises the memo, so a
  365-day simulation alone cannot prove coherence — it must be paired with an
  agent read or a direct `cachedZoneMean` probe.
- `bun run farmbench smoke --seed 1` prints
  `kind: m0_noop_clock_smoke` and "does not run farm mechanics", so it cannot
  observe the cache or grid ticks at all.
- `bun scripts/bench/parallel-bench.ts` imports kernel/delta/LOD/shard modules
  but not `rollup-cache.ts`; it checks worker determinism only.

## Evidence

- Probe 4 (`probes/probe-04-year-scale-evidence.seed1.out`):
  - `TICKS_PER_CROP_YEAR: 1460`, `GRID_TICKS_PER_YEAR: 1460`, 4 ticks/day.
  - Full-year grid+zone artifact `realism/baseline/2026-12-01/baseline.perf.json`
    records `ticks: 1460`, `cellM: 1`, `zonesEnabled: true`, `gridEnabled: true`,
    `gridNightCloseP95Ms: 53.64`, final hash `a8713b8e…`.
- Probe 3: a real seeded dispatcher day loop shows the cache warm/bump/re-read
  cycle inside a live run (version 4 → 8, entries 1 → 0, recomputed mean
  equals fresh, quality reaches NAV).
- `bun test tests/unit/parallel-rollup-cache.test.ts`: 7 pass (including the
  30 s two-session world-isolation case).
- `bun scripts/bench/parallel-bench.ts --ticks 2 --seed 1`: determinism
  0/1/2/4/8 identical (hash `02766485`), p95 1.192 ms for workers=0.

## Verdict for this stage

**Partial / unverifiable at year scale.** Coherence holds in the short fixed
seed-1 loop and in unit tests. The full-year artifact proves the grid closes
all 1,460 ticks, but it does not exercise the memo; no live 365-day dispatcher
year was run in this environment.

## Fix

- Add an annual coherence check to the year harness: call
  `cachedZoneMean` (or `get_grid_status`) after each Night close in a
  deterministic year replay and assert `cached === fresh` and `version` moves
  with dirty ticks. This would produce real year-scale coherence evidence.
- Make `farmbench smoke` (or a new `--spatial` flag) run one grid+zone day so
  the smoke command exercises the seam it is named as a probe for.

## Implementation status (2027-01-01)

**Fixed (probe surfaces).** `bun run farmbench smoke --spatial --seed 1` runs
a zoned grid day and fails if `qDayCacheCoherent !== true`;
`scripts/bench/parallel-bench.ts` reports `rollup cache coherence (warm v0 ->
bump v1, reread coherent): true` (F8). A full 365-day live dispatcher year was
not executed (documented limitation in `verification.md`).
