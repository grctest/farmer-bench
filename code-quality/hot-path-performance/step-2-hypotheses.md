# Step 2 — Hypotheses

Each hypothesis names the allocation, serialization, or redundant computation proposed for removal and the invariant that keeps values, draw addresses, system order, and hashes unchanged. None of these changes was applied to the repository; they are analysed here and specified exactly in [findings-and-fixes.md](findings-and-fixes.md).

## H-1 — Repeated whole-state serialization in `executeCommand`

**Observation.** `src/farmbench/engine/commands.ts#executeCommand:56` calls `canonicalHash(state)` at `:68`, `canonicalHash(applied)` at `:73` (to build the log id), and `canonicalHash(next)` at `:95`. All three serialize the entire `FarmState` from scratch. Measured 1.409 ms for one command on a seed-1 ticked state versus 0.266 ms for the same three hashes via `canonicalHashCached` (5.29×).

**Hypothesis.** Replace all three with `canonicalHashCached`. The engine treats state as immutable (`design-decisions.md#Immutable state`); `applyEffects` (`effects.ts#applyEffects:104`) and `appendOperationsLogEntry` (`operations-log.ts#appendOperationsLogEntry:54`) return new objects via spreads and never mutate prior state, so the `WeakMap<object,string>` subtree cache in `core/canonical.ts:16` is exact rather than approximate. The encoded bytes are produced by the same `encode` function; the cached path only skips re-serializing unchanged child objects. Therefore `stateHashBefore`, the 8-character id suffix, and `stateHashAfter` are bit-identical.

**Risk / guard.** The cache is module-global and keyed by object identity; it is only safe because no engine code mutates a state in place. An equivalence test must assert `canonicalHash(x) === canonicalHashCached(x)` for `state`, `applied`, and `next` (already verified out of tree for `state`), plus an `executeCommand` result-hash comparison. No change to draw order or system order is involved.

## H-2 — Observation rebuild and four-fold NAV computation

**Observation.** `src/farmbench/engine/observe.ts#buildObservation:1066` has no identity cache, so each `get_observation` rebuilds every view. Its finance block (`:1149-1152`) calls `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`, which delegates to `scoreFarmRun(state, state, outcome)` (`state/nav.ts#terminalNavCents:65-70`). `scoreFarmRun` computes both holding and forced breakdowns for opening and terminal states (`scoring.ts:654-659`), so an observation pays up to four NAV folds even though it publishes one number. Measured: second identical `buildObservation` read costs 0.175 ms; `terminalNavCents` 0.023 ms versus `computeNav` 0.008 ms.

**Hypothesis.** (a) Compute the published `finance.navCents` from the existing identity-cached `facade.ts#navSnapshot` path (one fold, basis selected identically by `isBankrupt`), honoring `options.navCents` when supplied. (b) Cache the entire `Observation` by `FarmState` identity for the default-options case only. Probed evidence: `terminalNavCents(state,'completed') === computeNav(state).total`, `terminalNavCents(state,'bankrupt') === forcedLiquidationNav(state)`, and `navSnapshot(run).navCents === expected` across 40 seed-1 ticks; two consecutive `buildObservation(state)` calls produced identical `canonicalHashCached(observation)` digests and left the state hash unchanged.

**Risk / guard.** `options` carries `navCents`, `rounds`, and other fields, so a naive cache could leak options from one caller into another; the cache key must exclude non-default options (compute uncached in that case) and remain a `WeakMap` keyed by state so it is GC-bounded. All observation builders were scanned for `Date.now`, `Math.random`, and `performance.now` (none found), and the equal-digest probe confirms observational purity for repeated reads.

## H-3 — Per-draw allocation and prefix-key construction in RNG

**Observation.** `src/farmbench/core/rng.ts#drawUniform:179` calls `prefixBytes(seed, stream)` (`:148`) which builds a template-string key on every draw, then allocates three `Uint8Array`s for day/phase/index plus a new `Uint8Array` input and a `DataView` per draw (`:188-204`). This function underlies `uniform`, `bernoulli`, `choice`, `poisson`, `gamma`, `beta`, `normal`, and `logNormal` with 79 named streams (`rng.ts#RNG_STREAMS:7`).

**Hypothesis.** Keep the framing bytes and blake2b digest exactly as-is, but (a) look prefixes up through a nested `Map<seed, Map<stream, Uint8Array>>` so no key string is allocated on a hit, and (b) reuse a single growable scratch `Uint8Array` + `DataView`, hashing only `subarray(0, offset)` so stale bytes are never included. Preserve the existing 1024-entry FIFO bound. Out-of-tree probe: 50,000 seed-1 draws produced identical FNV digest `f08db2bf`, identical value-by-value comparison, and 228.29 ms → 206.35 ms (1.11×). The modest speedup is expected because blake2b dominates; the change removes allocation pressure in long runs rather than changing throughput dramatically.

**Risk / guard.** `blake2b` must receive the exact framed prefix + suffix bytes; a scratch buffer that is reused must be truncated with `subarray`, never hashed whole. Cross-platform determinism is preserved by keeping the existing explicit big-endian length framing (`framePart`, `rng.ts#133`) and the existing `getBigUint64(0, false) >> 11n` conversion (`rng.ts#211`). Test with the RNG-isolation suite and a fixed-coordinate digest comparison.

## H-4 — Rollup-cache string keys and duplicate zone maps

**Observation.** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:112` builds a `fieldId|zoneId|layer|vN` string key on every access (`:119`, `zoneKeyFor:97`), and `cachedFieldRollup:136` builds two separate arrays with `zones.map(...)` (`:146-151`). A hit probe on a 200×200 grid measured 0.2 µs → 0.1 µs for a nested `WeakMap<FieldGrid, Map<layer|zone, number>>` variant.

**Hypothesis.** Key by field-object identity in a `WeakMap`, keep the cache version check (`entry.version === cache.version`) and the `hits`/`misses`/`bumps` counters, and compute the zone-mean and acre arrays in one loop. Values come from the same `zoneMean`/`fieldRollup` functions, so IEEE-754 results and float accumulation order are unchanged. `markRollupDirty` still clears all entries, so no stale raster value can survive a tick.

**Risk / guard.** The existing string key includes `fieldId`, which distinguishes fields even if different `FieldGrid` objects share an id; the nested variant must keep a per-field inner map and include `layer` and `zoneId` in its key. `globalRollupCache` is still used by `grid-tick.ts:530` when no world cache exists, and `dispatcher.ts:1317` passes the per-world cache — both remain valid.

## H-5 — Night invariant double scan and sub-microsecond orchestration

**Observation.** `facade.ts#endPhase:269-272` validates the incoming state, then `tick.ts#runTick:94-96` validates the outgoing state, so a validated Night tick runs `assertStateInvariants` twice (measured 0.115 ms each, ≈0.23 ms of the 1.648 ms Night tick). Separately, `endPhase` rebuilds `catalogSystemOptions`/`standardSystemNames` on every cache hit (`facade.ts:241-254`, ≈0.4 µs), and `tick.ts#assertSameSystemSet:105` uses O(n²) `filter`/`includes` with a fresh `Set` in `validateSystemOrder:124` (≈0.31 µs for 8 systems).

**Hypothesis.** Do **not** remove either invariant scan: they guard different states (pre-tick and post-tick) and removing one weakens a fail-fast determinism gate for a ≤14% tick saving. The only conservative micro-change is to cache the resolved expected-name list alongside the cached system set inside `SYSTEM_SET_CACHE`, and to avoid re-entering `validateSystemOrder` when the set is the cached default. Values and order are unaffected; the expected-name contract remains `systems.ts#standardSystemNames`. This is recorded as Low severity (F-06), not as a recommended first fix.

## H-6 — Distribution-helper double coordinate validation

**Observation.** `bernoulli` (`rng.ts#263`), `choice` (`:281`), `poisson` (`:305`), and `beta` (`:360`) call `validateCoordinates` themselves and then call `drawUniform`, which validates again at `:186`. Measured overhead: 1.2 ms per 100,000 `bernoulli` draws (≈0.012 µs/draw).

**Hypothesis.** Introduce an internal unchecked draw helper used after the outer validation, keeping `uniform`'s public validation intact. Draw bytes and therefore values are unchanged (proved by the `bernoulli` count 50,322 equaling the equivalent `uniform`-comparison count 50,322 at seed 1). Severity Low (F-07); only worth doing alongside F-03 because the per-draw saving is ~2.5% of the already optimized draw path.

## H-7 — Budget-harness gap (measurement validity)

**Observation.** `tick-bench.ts#213-228` silently skips the standard p95 regression when `realism/baseline/2026-11-11/baseline.perf.json` is absent; that file does not exist in this checkout. `check-budgets.ts` defaults to the equally absent `realism/bench/bench.json`, and `parallel-bench.ts` writes into `realism/bench/` unconditionally. `TICK BENCH GATE PASS` therefore currently certifies only the synthetic 500 ms band.

**Hypothesis.** Make the missing baseline fail closed, commit a frozen seed-1 baseline fixture, and parameterize the parallel bench's output paths so a read-only audit can run it. This does not touch simulation code; it restores the ability to prove "after ≤ before × 1.1" with a fixed reference. Severity Medium (F-04) because every proposed optimization needs a gate that actually compares against a baseline.
