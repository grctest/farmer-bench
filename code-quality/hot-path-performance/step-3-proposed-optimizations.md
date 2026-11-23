# Step 3 — Proposed optimizations (conservative, not applied)

Every change below is a **proposal**. The repository was not edited; the "after" column comes from an out-of-tree implementation of the same algorithm (`/tmp/opencode/hotpath-audit/probe.ts` and `probe2.ts`) that imports the real repo modules and compares byte-level digests. The exact severity-ranked fix list lives in [findings-and-fixes.md](findings-and-fixes.md).

## 3.1 Canonical hashing in command execution (F-01)

**File/symbol:** `src/farmbench/engine/commands.ts#executeCommand:56`, calls at `:68`, `:73`, `:95`.

**Proposed change.** Import `canonicalHashCached` from `core/canonical.ts` and use it for all three hashes:

- `const stateHashBefore = canonicalHashCached(state);`
- id suffix `canonicalHashCached(applied).slice(0, 8)` at `:73`
- `stateHashAfter: canonicalHashCached(next)` at `:95`

Keep `hashEffects(plan.effects)` unchanged. Do **not** replace the cached serializer in any code path that mutates serialized objects after hashing.

| Measurement (seed-1 ticked state, median of 7) | Before | After (proposed) | Ratio |
|---|---:|---:|---:|
| Three whole-state hashes (`executeCommand` pattern) | 1.409 ms | 0.266 ms | 5.29× |
| Single whole-state hash | 0.505 ms | 0.169 ms | 2.99× |

**Equivalence.** `canonicalHash(state) === canonicalHashCached(state)` and the same for the ticked state (both `true`); the three-hash result strings are identical. `applyEffects` and `appendOperationsLogEntry` return fresh objects (`effects.ts:131`, `operations-log.ts:60`), satisfying the WeakMap immutability contract.

## 3.2 Observation build and NAV reuse (F-02)

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1066`, finance block `:1149-1152`; reuse `src/farmbench/engine/facade.ts#navSnapshot:299`.

**Proposed change (minimal, lowest-risk form).** When `options.navCents === undefined`, derive the published NAV from a state-keyed NAV snapshot rather than `terminalNavCents`: expose a state-level `navSnapshotForState(state)` from `facade.ts` (or a `WeakMap` in `scoring.ts`/`state/nav.ts`) that returns `{ navCents, navBasis }` using `computeNav(state).total` / `forcedLiquidationNav(state)` selected by `isBankrupt(state)`; keep `options.navCents` override semantics exactly. Optional second step (needs a fuller test matrix): add a `WeakMap<FarmState, Observation>` guarded by "default options only" so repeated same-tick reads avoid the second full rebuild.

| Measurement (seed-1 state, median of 30/7) | Before | After / marginal |
|---|---:|---:|
| `buildObservation(state)` | 0.321–0.397 ms | cached read: ≈0 ms (proposed, default options only) |
| Second identical observation read | 0.175 ms | avoided (proposed) |
| NAV fold inside observation | `terminalNavCents` 0.023 ms | `computeNav`/cached NAV 0.008 ms / ≈0 ms |

**Equivalence.** Across 40 seed-1 ticks: `terminalNavCents(s,'completed') === computeNav(s).total`, `terminalNavCents(s,'bankrupt') === forcedLiquidationNav(s)`, and `navSnapshot(run).navCents === expected` all `true`; all 40 observed states were `holding` basis. Two consecutive `buildObservation` calls produced the same `canonicalHashCached(observation)` digest `5e2abe03…a61` and left `canonicalHashCached(state)` unchanged. No wall-clock or random calls exist in `observe.ts`, `observe-views.ts`, or `observe-alerts.ts`.

## 3.3 RNG per-draw allocation (F-03)

**File/symbol:** `src/farmbench/core/rng.ts#prefixBytes:148`, `#drawUniform:179`, `#prefixCache:127`, `#MAX_PREFIX_CACHE_ENTRIES:130`.

**Proposed change.**

1. Replace the single `Map<string, Uint8Array>` prefix cache with `Map<string, Map<string, Uint8Array>>` keyed first by seed, then by exact stream string; keep a single counter with the same 1024-entry FIFO eviction.
2. Replace the per-draw `new Uint8Array(...)` and `new DataView(input.buffer)` with module-scoped scratch storage sized on demand (`new Uint8Array(max(needed, 2 × current))`), writing prefix and framed day/phase/index into it.
3. Hash `scratch.subarray(0, offset)` so only the freshly framed bytes are digested.
4. Keep `framePart`, the `getBigUint64(0, false) >> 11n` conversion, and all coordinate validation unchanged.

| Measurement (50,000 seed-1 draws, median of 5) | Before | After (proposed variant) | Ratio |
|---|---:|---:|---:|
| `uniform` loop | 228.29 ms | 206.35 ms | 1.11× |

**Equivalence.** Both variants produced digest `f08db2bf` (FNV-1a over float64 bits) and all 50,000 values compared equal. The scratch-growth branch was exercised only with coordinates far below the initial 4 KiB capacity; an implementation must add a probe with an unusually long `phase` string to cover growth.

## 3.4 Rollup cache key/array allocation (F-05)

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor:97`, `#cachedZoneMean:112`, `#cachedFieldRollup:136`.

**Proposed change.** Add `WeakMap<FieldGrid, Map<string, RollupCacheEntry>>`-backed storage to `RollupCache` (or an auxiliary module map) keyed by `layer|zoneId`, still gated by `entry.version === cache.version`. In `cachedFieldRollup`, build the `means` and `acres` arrays in one pass instead of two `zones.map` calls. Keep `markRollupDirty` clearing entries, keep `rollupCacheStats` counters, and keep `globalRollupCache` and the per-world cache path intact (`grid-tick.ts:530`, `dispatcher.ts:1317`).

| Measurement (200×200 grid, 100×100 zone, warm hit, median of 300) | Before | After (proposed variant) | Ratio |
|---|---:|---:|---:|
| `cachedZoneMean` hit | 0.2 µs | 0.1 µs | 1.62× |

**Equivalence.** Both returned `10.000000000` for the seeded nitrogen fixture. `zoneMean` and `fieldRollup` are unchanged, so accumulation order and IEEE-754 results are identical. Note the absolute saving is tiny; this is a low-severity cleanup, not a priority.

## 3.5 Tick orchestration micro-cleanups (F-06)

**File/symbol:** `src/farmbench/engine/facade.ts#endPhase:232-265`, `src/farmbench/engine/tick.ts#assertSameSystemSet:105` / `#validateSystemOrder:122`.

**Proposed change.** Store the resolved `expected` name list in the `SYSTEM_SET_CACHE` entry alongside the systems so a cache hit does not call `catalogSystemOptions` + `standardSystemNames` again; optionally precompute an index/Set for system names instead of rebuilding a `Set` and doing O(n²) `includes`. Keep `assertSameSystemSet`'s throw message and every invariant check byte-for-byte.

| Measurement | Before | After (proposed) |
|---|---:|---:|
| `catalogSystemOptions` + `standardSystemNames` per tick | ≈0.4 µs | 0 µs on cache hit |
| `assertSameSystemSet` (8 systems) | 0.31 µs | ≤0.31 µs |

**Equivalence.** `standardSystemNames` is a pure function of the same options; the cache key (`catalog.hash:competitors:rulesetId`, `facade.ts:238`) already guarantees those options match. No financial, draw, or ordering change.

## 3.6 Distribution helpers (F-07)

**File/symbol:** `src/farmbench/core/rng.ts#bernoulli:263`, `#choice:281`, `#poisson:305`, `#beta:360`.

**Proposed change.** Route their internal draws through an unchecked variant once `validateCoordinates` has run, matching the public behaviour of `uniform`. No stream names, addresses, or framing change.

| Measurement (100,000 draws, median of 5) | Before | After (proposed) |
|---|---:|---:|
| `bernoulli` | 532.0 ms | ≈530.8 ms (equivalent `uniform` loop) |

**Equivalence.** `bernoulli(0.5, '1', 'markets', 1, 'morning', i)` and the equivalent `uniform('1','markets/bernoulli',...) < 0.5` both produced 50,322 accepted draws at seed 1, confirming the namespace and threshold semantics are preserved.

## 3.7 Budget harness (F-04)

**Files:** `scripts/bench/tick-bench.ts#213-238`, `scripts/bench/check-budgets.ts#10-29`, `scripts/bench/parallel-bench.ts#399-408`.

**Proposed change.** (a) Fail closed when `realism/baseline/2026-11-11/baseline.perf.json` cannot be read, instead of setting `baselineP95 = null`; (b) commit that frozen seed-1 baseline fixture; (c) accept `--json`/`--out-dir` overrides for every file written by `parallel-bench.ts` so an audit can run it without mutating the repository; (d) keep the synthetic ≤500 ms and worker-parity gates unchanged. No simulation code changes.

| Gate behaviour | Before | After (proposed) |
|---|---|---|
| `bench:tick --budget` with no baseline fixture | `TICK BENCH GATE PASS` (standard regression skipped) | non-zero exit with "baseline missing" |
| `check-budgets.ts` with no `bench.json` | file-read failure | explicit "missing fixture" failure |
| `parallel-bench.ts` default run | writes 3 files under `realism/bench/` | writes only to `--out-dir` |

**Equivalence.** Measurement-only; canonical hashes, draws, and state ordering are untouched.
