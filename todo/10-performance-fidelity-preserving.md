# 10 — Performance, concurrency & resource efficiency (fidelity-preserving, do last)

Sources: PERF-1..PERF-9 · SMELL-12 · coordinates with tasks 01–04 (correctness first).

## Goal

Make the correct simulator cheaper to run — without changing what it computes. Every
optimization ships with an equivalence proof; anything that cannot prove equality (or an
explicitly-bounded, reviewed tolerance) does not land. Realism/accuracy outranks speed, always.

## Background (as-is) and work items

1. **PERF-1 — RNG hot path** (`core/rng.ts:111-148`, `spatial/weather-field.ts:109-132`,
   `grid-tick.ts:374-473`, `layers.ts:143-158`): `uniform()` pays `new TextEncoder()` +
   per-part encode + `Uint8Array`/`DataView` + `blake2b` per draw; `cellDelta` does 3× draws per
   cell; `poisson` is O(mean) inverse-CDF; `gamma` retries up to 10k attempts × 3 hashes.
   _Work:_ hoist encoder, cache seed/stream prefix bytes, chunk-batch draws (hash once per
   chunk, expand via counter-mode). Prove draw-identical output on seed fixtures (all streams,
   incl. `poisson`/`gamma` tails) before/after.
2. **PERF-2 — Per-tick invariant scans** (`tick.ts:62`, `facade.ts:180-187`,
   `invariants.ts:44-73,710-888`): 2 full validations per phase tick (~1460/yr), ~20 sub-asserts,
   16× `Set` builds + `flatMap` value arrays. _Work:_ add `runTick(..., {validate})` flag; validate
   once per day (Night) in the standard path, keep cheap clock-monotonic check inline; full validation
   stays available per-tick behind env flag for debugging. Prove: Night-only validation catches all
   fixture violations the per-tick mode catches (negative-test suite).
3. **PERF-3 — SQLite per-phase commits** (`run-store.ts:216-218,377-427,596-674`,
   `dispatcher.ts:449-462`): full-state `canonicalStringify` + `synchronous=FULL` + prepare/finalize
   churn, 4×/day. _Work (with task 03's schema):_ cache prepared statements, `synchronous=NORMAL`
   (WAL already on), snapshot 1×/day + day-log per phase, batch multi-phase commits. Prove: reopened
   stores score/replay identically; crash-recovery semantics documented.
4. **PERF-4 — Per-call envelope/snapshot** (`dispatcher.ts:562-576,278-330,718-727`,
   `facade.ts:191-201`, `state/nav.ts:43-48`, `observe.ts:497-503`): `snapshot()` + `computeNav`
   (~12 reduces) + `JSON.stringify` reflection diff per tool call (12+ rounds/phase). _Work:_ cache
   `{tick, stateHash, navCents}` on state identity; replace stringify-diff with version counters /
   dirty flags set by tool handlers. Prove: cached envelope === fresh envelope on mutation fixtures.
5. **PERF-5 — Unbounded retention** (`grid-tick.ts:155-161,282-298`, `dispatcher.ts:752-757`,
   `replay-cursor.ts:43-63`, `run-store.ts:155-163,389-407`): global `gridStore` (18×`Float32Array`/field,
   never evicted except tests), push-only transcript/notices/events/ledger, `Array.from(Float32Array)`
   (4B→~8B JS numbers), `frames[]` materializing all snapshots. _Work:_ LRU/evict `gridStore` by
   `(seed,field)` with refcount; ring-cap + spill-to-SQLite policy from task 03; streaming replay cursor
   (one snapshot at a time). Prove: eviction/replay-streaming reproduces scores/diffs on long seasons.
6. **PERF-6 — 12-pass scoring** (`scoring.ts:56-255,324-406,639-650`, `nav.ts:43-48`): separate
   reduces per bucket ×2 (holding+forced) ×2 again for terminal-on-same-state; `computeDetailedNav`
   rescans thrice more. _Work (builds on task 01's `navCore`):_ single fold returning all components;
   fast path `opening===terminal && completed`; memoize land/obligation totals per tick version.
   Prove: single-fold NAV === legacy per-bucket sums on fixtures (equality, not tolerance).
7. **PERF-7/8 — Spatial parallel path** (`parallel/pool.ts:59-113`, `shards.ts:107-130`,
   `kernels.ts:77-88`, `grid.ts:239-312`, `snapshot-delta.ts:30-90`, `io.ts:41-217`,
   `grid-tick.ts:475,484-945`, `rollup-cache.ts:67-170`): per-close shard planning, filter/sort/merge,
   per-value `DataView`, full-O(cells) dirty compares, `entries.clear()` per tick (≈0% cache hits),
   double-pack snapshot copies, `benchNightClose` looping all cells despite dirty set. SMELL-12:
   the parallel kernels benchmark a synthetic "weighted sum", never the real `grid-tick.ts` logic.
   _Work:_ plan shards once per run (cache by cells/workers); merge without sort when ordered; hoist
   `DataView`; loop dirty chunks only; per-field versioned rollup cache with per-layer dirty bits;
   snapshot via `slice()`/`structuredClone`, delta-encode from source rasters; move synthetic kernels
   to `scripts/bench/support/` or wire them to the real path. Prove: sharded/merged results ===
   single-threaded results on 1m/5m/10m fixtures; cache-hit metrics logged.
8. **PERF-9 — Benchmark timing itself** (`validity/performance.ts:59-123`,
   `nightly-harness.ts:88-177`, `orchestration.ts:271-273`): `Date.now()` single samples, no warmup,
   double driver runs, ~40k hashes for the 20k gate, engine regressions hiding in provider `latencyMs`.
   _Work (with task 04's gate change):_ `performance.now()`/`hrtime`, N iterations, median/p95 +
   ticks/sec and cells/sec; separate `engineMs` vs `providerMs`; reuse one harness-seed hash as PRNG
   seed instead of hash-per-example. Prove: budget numbers reproducible across runs (±documented noise).

## Acceptance criteria

- [ ] Each sub-item ships with an equivalence proof (test/fixture): identical outputs (hashes, NAV,
  diffs, replays) before/after, or an explicitly-bounded tolerance reviewed and documented.
- [ ] No physics skipped, no timesteps coarsened, no economics approximated for speed (review checklist).
- [ ] 1m-grid benchmark shows measurable improvement (ticks/sec, cells/sec) with zero fidelity delta;
   5m/10m do not regress.
- [ ] Synthetic parallel kernels either moved to `scripts/bench/` or proven equivalent to the real path.
- [ ] `bun run check` + `bun test` (incl. perf/golden suites) green.

## Fidelity guardrails (the whole point of sequencing this last)

- Optimize the corrected system (tasks 01–04 green) — never the buggy one.
- If an optimization cannot prove equivalence, it is rejected, no matter how fast. Document rejected
  attempts and why, so they are not retried silently.

## Risks / notes

- Largest proof burden in the sequence; budget time for fixtures (seed-stream vectors, lot-split NAV
  fixtures, long-season retention fixtures, 1m/5m/10m spatial fixtures).
- Coordinate snapshot cadence (PERF-3) and retention caps (PERF-5) with task 03's transactional schema.
