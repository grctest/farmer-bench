# Step 1 — Profile

Profiling was done before any proposed change, with fixed seed `1`, no live provider, and no repository writes. All numbers below are the shipped code ("before"). The out-of-tree probe scripts live in `/tmp/opencode/hotpath-audit/` and import the real repo modules directly.

## 1.1 `bun run bench:tick` — standard ticks and synthetic realism kernels

Command: `bun run bench:tick --ticks 40 --seed 1` and `bun run bench:tick --ticks 1460 --seed 1`, twice each. No `--json` was passed, so no `realism/bench/bench.json` was written.

| Run | n | standard p50 | standard p95 | standard mean | standard max | synthetic p50 | synthetic p95 | synthetic checksum |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 40 ticks, run A | 40 | 1.687 ms | 11.521 ms | 2.569 ms | 18.370 ms | 0.278 ms | 0.911 ms | 33.8787 |
| 40 ticks, `--budget` | 40 | 1.585 ms | 11.322 ms | 2.425 ms | 16.727 ms | 0.212 ms | 0.858 ms | 33.8787 |
| 1,460 ticks, run A | 1,460 | 1.020 ms | 1.823 ms | 1.261 ms | 16.733 ms | 0.209 ms | 0.239 ms | 1236.5729 |
| 1,460 ticks, run B | 1,460 | 1.031 ms | 1.859 ms | 1.274 ms | 16.768 ms | 0.210 ms | 0.243 ms | 1236.5729 |

Heap after the 40-tick run: 1.7 MB → 26.9 MB (Δ 25.29 MB); after the 1,460-tick run: 1.6 MB → 31.5 MB (Δ 29.87 MB). The synthetic raster is 3.7 MB (2 × 162,000 cells × 3 layers × 4 B + 1,500 × 8 B). The synthetic checksum is identical across repetitions and across tick counts, confirming the harness is deterministic at seed 1.

The short (40-tick) run shows a much larger p95/max than the full-year run because of JIT warmup and one-time catalog/state setup inside the timed window; the 1,460-tick steady-state profile is the useful budget signal: **standard p95 ≈ 1.8 ms**, well inside the published 50 ms tick budget (`src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS:34`), and synthetic realism p95 ≈ 0.24 ms, far below the 500 ms guardrail (`scripts/bench/tick-bench.ts:229`).

## 1.2 Component timings (median, out-of-tree probe, seed 1)

From `/tmp/opencode/hotpath-audit/results.txt` and `results3.txt`, importing the real modules:

| Hot path / operation | Measured | Where |
|---|---:|---|
| `canonicalHash(state)` (uncached) | 0.505 ms | `core/canonical.ts#canonicalHash:37` |
| `canonicalHashCached(state)` (identity subtree cache) | 0.169 ms (2.99× faster) | `core/canonical.ts#canonicalHashCached:48` |
| `commands.ts`-style 3× whole-state hash, uncached | 1.409 ms | `engine/commands.ts:68,73,95` |
| Same 3 hashes via `canonicalHashCached` | 0.266 ms (5.29× faster) | proposed variant |
| `buildObservation(state)` | 0.321–0.397 ms | `engine/observe.ts#buildObservation:1066` |
| Marginal cost of a second identical `buildObservation` read | 0.175 ms | no identity cache exists |
| `scoreFarmRun(state, state)` | 0.018 ms | `engine/scoring.ts#scoreFarmRun:641` |
| `terminalNavCents(state, 'completed')` | 0.023 ms | `engine/state/nav.ts#terminalNavCents:65` |
| `computeNav(state)` | 0.008 ms | `engine/scoring.ts#computeNav:516` |
| `assertStateInvariants(state)` | 0.115 ms | `engine/state/invariants.ts` |
| `endPhase`, Night (validated) | 1.648 ms | `engine/facade.ts#endPhase:232` |
| `endPhase`, non-Night | 1.421 ms | same |
| `assertSameSystemSet` (8 systems) | 0.31 µs | `engine/tick.ts#assertSameSystemSet:105` |
| `standardSystemNames(options)` | 0.3 µs | `engine/systems.ts#standardSystemNames:135` |
| `catalogSystemOptions(catalog, 'standard')` | 0.1 µs | `engine/systems.ts#catalogSystemOptions:68` |
| `uniform` 50,000 addressed draws | 228.29 ms | `core/rng.ts#uniform:97` |
| Proposed RNG scratch-buffer + nested-prefix variant | 206.35 ms (1.11× faster) | out-of-tree variant |
| `cachedZoneMean` hit (200×200 grid, 100×100 zone) | 0.2 µs | `engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:112` |
| Proposed nested-WeakMap cache hit | 0.1 µs (1.62× faster) | out-of-tree variant |

Interpretation: tick time is dominated by real state work (systems + the two invariant scans on Night close, ≈0.23 ms of the ≈1.65 ms validated tick). Orchestration helpers (`assertSameSystemSet`, `catalogSystemOptions`, `standardSystemNames`) are sub-microsecond and are **not** worth restructuring. The material waste is in serialization/hashing repeats (F-01), uncached observation rebuilds (F-02), and per-draw allocation in the RNG (F-03).

## 1.3 Cache-hit / coherence profile

- `facade.ts#snapshot:312` and `#navSnapshot:299` are `WeakMap<FarmState, …>` lookups; measured `snapshot(run)` on a warm state is effectively 0 ms.
- `canonical.ts#canonicalStringifyCached:25` on a warm state is effectively 0 ms; the SHA-256 step (0.173 ms) is the remaining cost.
- `endPhase` hits `SYSTEM_SET_CACHE` from the second tick onward, but still rebuilds `defaultOptions` on every tick (`facade.ts:241-254`) even though the expected-name list is needed only on a miss; cost ≈0.4 µs/tick.
- `rollup-cache.ts#markRollupDirty:69` clears the entire `entries` map on every version bump; `grid-tick.ts:529` bumps per grid tick, so cross-tick hits are rare in realism runs. Hits occur within a tick across repeated `get_grid_status` calls via `tools/registry/observability.ts#liveGridSummary:413`.
- The grid-tick uses the per-world cache (`world.rollupCache ?? globalRollupCache`, `grid-tick.ts:530`) and dispatcher tool calls pass `session.gridWorld.rollupCache` (`dispatcher.ts:1317`); operator telemetry reports `globalRollupCache` unconditionally (`dispatcher.ts:551`), so realism telemetry undercounts the live cache.

## 1.4 Budget-harness reality

- `bun run bench:tick --ticks 40 --seed 1 --budget` printed `TICK BENCH GATE PASS`, but this checkout has **no** `realism/baseline/2026-11-11/baseline.perf.json`; `tick-bench.ts:215-224` catches the read failure, sets `baselineP95 = null`, and silently skips the standard-tick regression check. Only the synthetic ≤500 ms check is actually enforced.
- `scripts/bench/check-budgets.ts` defaults to `realism/bench/bench.json`, which also does not exist in this checkout; it would fail with a file-read error rather than a budget decision.
- `scripts/bench/parallel-bench.ts:399-408` unconditionally writes `realism/bench/bench.json`, `H-profile-top10.json`, and `H-scaling-table.md`; running it would violate the read-only rule, so it was not run. `scripts/bench/year-proof.ts:236` also writes a JSON file by default (its `--json` can be redirected out of tree, but it still performs two full 1,460-tick years).
- The committed, read-only budget definitions are `validity/performance.ts#PERFORMANCE_BUDGETS:33` and `#PERFORMANCE_BASELINE:500`; `comparePerformanceProfile` checks p95 against `expectedP95Ms × toleranceMultiplier = 3` (`performance.ts:516-533`).

These gaps are recorded as F-04: without a frozen baseline fixture, "before/after" standard-tick regression cannot be gated automatically.

## 1.5 Dated occurrences / raw evidence provenance

The 1,460-tick seed-1 no-op replay regenerated in the probe matched every committed golden hash (see [step-4-equivalence-proof.md](step-4-equivalence-proof.md)). Selected harness outputs are preserved at `/tmp/opencode/hotpath-audit/results.txt`, `results2.txt`, and `results3.txt`; the full `bun run check` log is `/tmp/opencode/farmbench-check.log`.
