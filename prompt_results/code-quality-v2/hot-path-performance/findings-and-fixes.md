# Findings and fixes — hot-path performance

Severity-ranked; all fixes are prose proposals, none applied. **[S]** source-verified, **[R]** runtime-probed. Since no code changed, there are no "after" numbers; see `step-4-equivalence-proof.md` for the protocol.

## F1 — High **[S]** `canonicalHashCached` is a no-op; the real subtree cache exists but is not used

**Location**: `src/farmbench/core/canonical.ts#canonicalHashCached` (lines 53-55), `#canonicalStringifyCached` (lines 25-27), `#CANONICAL_STRING_CACHE` (line 16).

`canonicalHashCached` calls `canonicalHash`, which calls `canonicalStringify` with no `WeakMap`. Every `snapshot()` → `stateHash()` (`src/farmbench/engine/facade.ts#stateHash`, line 398) fully reserializes state despite `canonicalStringifyCached` being available and already documented as byte-identical.

**Fix**: implement `canonicalHashCached` as a SHA-256 over `farmbench-canonical-json-v${CANONICAL_VERSION}\0` + `canonicalStringifyCached(value)` (same domain prefix as `canonicalHash`). Keep `canonicalHash` untouched as the uncached arbiter. Verify with `tests/unit/zz-todo-v3-contracts.test.ts:1060,1066` and golden hashes.

## F2 — High **[S]** Enabling F1 is unsafe until `createSession` stops mutating state in place

**Location**: `src/farmbench/runner/dispatcher.ts#createSession` (lines 374-385) assigns `run.state.extendedSystems.marketRhythm` directly.

The identity-keyed serializer assumes immutable objects (its own doc comment at `canonical.ts:19-24`). In-place mutation after a cached hash would serve a stale subtree.

**Fix**: make `createSession` clone `run`/`run.state` before the defaulting assignments, or add an explicit invalidation hook on the `CANONICAL_STRING_CACHE` when `createSession` mutates. Do not land F1 without this; re-run determinism tests with two sessions sharing a run.

## F3 — Medium **[S]** `get_observation` bypasses the bounded observation cache

**Location**: `src/farmbench/tools/registry/observe.ts:310` calls `buildObservation` directly; `src/farmbench/engine/observe.ts#cachedObservation` (lines 664-683) exists with FIFO limit 16.

**Fix**: call `cachedObservation(state, options)` and compute `rumours` afterwards (outside the cached payload). Keep the exact option set so `observationCacheKey` (seed, includeYesterday, navCents, rounds, full transcript) is stable. Re-check `lat.md/runner-internals.md#Observation and result caching` still matches.

## F4 — Medium **[S]** Rollup cache has no entry cap and a non-compacted WeakRef registry

**Location**: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (lines 54-66), `#cachedZoneMean` (lines 133-156), `#liveCaches` (line 49).

`entries` grows per `(scope, field, zone, layer, version)` with no `MAX_ENTRIES`; `liveCaches` never drops dead WeakRefs. This conflicts with `lat.md/design-decisions.md#Resource discipline` ("caches are bounded").

**Fix**: add `MAX_ROLLUP_ENTRIES` with FIFO eviction inside `cachedZoneMean` and prune deref'd refs in `liveRollupCaches()` (or during `notifyZoneCommits`). Memo-only change; no engine math or hash effect.

## F5 — Low **[S]** Per-draw RNG allocation remains

**Location**: `src/farmbench/core/rng.ts#drawUniform` (lines 180-214) allocates a fresh `Uint8Array` and `DataView` per draw; the framed prefix is already cached with a 1,024-entry cap.

**Fix (optional)**: reuse a bounded module scratch buffer with explicit length, then prove byte-identical blake2b input against golden vectors. Reject if any framing changes.

## F6 — Info **[R]** Baseline within budget; full validation blocked

`bun run bench:tick` (seed 1) shows standard tick p95 22.702 ms and realism p95 0.953 ms against the published 500 ms realism budget; realism checksum `33.8787`. Full `bun run check` (file-size gate) and `bun test` (600 s timeout) do not complete — see `step-6-validation.md`. Do not attribute these blockers to the proposed optimizations.

## Guardrails respected

No value, draw, system order, or hash was changed; no golden fixture or reference-year baseline was updated; no prompt/audit folder was touched.
