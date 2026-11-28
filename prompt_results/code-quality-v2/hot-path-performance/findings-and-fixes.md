# Findings and fixes — hot-path performance (current source)

Severity-ranked; all fixes are prose proposals, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F1, High): `canonicalHashCached` no-op
`src/farmbench/core/canonical.ts:53-57` now hashes `canonicalStringifyCached(value)` under the same `farmbench-canonical-json-v1\0` domain prefix; `src/farmbench/engine/facade.ts:398-399` `stateHash` now calls it. No fix remains. [SRC] + [RT] (cached==uncached assertions pass)

### RESOLVED (was F2, High): unsafe in-place session defaulting
`src/farmbench/runner/dispatcher.ts:379-388` clones `run` and `run.state` before assigning `marketRhythm`, so the identity-keyed cache cannot see a mutated subtree. No fix remains. [SRC]

## Current findings

### F1 — Medium **[SRC]** `get_observation` bypasses the bounded observation cache
**Location**: `src/farmbench/tools/registry/observe.ts:311` calls `buildObservation`; `src/farmbench/engine/observe.ts#cachedObservation:674` (FIFO 16) is used only by `providers/prompt.ts:374`.
**Fix**: call `cachedObservation(state, { includeYesterday?, seed? })`, then add `rumours` outside the cached payload. Keep the exact option set so `observationCacheKey` (`observe.ts:642`) is stable. Re-run `bun run bench:tick`, `bun test tests/unit/tool-schema-parity.test.ts`, and confirm `lat.md/runner-internals.md#Observation and result caching` still matches. No engine math or hash change.

### F2 — Medium **[SRC]** Rollup cache is unbounded and its WeakRef registry is not compacted
**Locations**: `rollup-cache.ts#createRollupCache:54-66`, `#cachedZoneMean:133-156`, `#liveCaches:49`, `#liveRollupCaches:70-77`.
`entries` grows per key without a cap; dead `WeakRef`s are filtered but never removed from `liveCaches`. Conflicts with `lat.md/design-decisions.md#Resource discipline`.
**Fix**: add `MAX_ROLLUP_ENTRIES` with FIFO eviction inside `cachedZoneMean` and splice deref'd refs in `liveRollupCaches`, mirroring `rng.ts:130-131`. Memo-only; verify `parallel-rollup-cache` (6/6 [RT]) and tick checksum 33.8787 stay unchanged.

### F3 — Low **[SRC]** Per-draw RNG allocation remains
**Location**: `src/farmbench/core/rng.ts#drawUniform:180-214` allocates a `Uint8Array`, `DataView` and three encoded arrays per draw; the framed prefix cache (`:128-171`, cap 1024) already removes the repeated prefix work.
**Fix (optional)**: reuse a bounded scratch buffer with explicit length; prove byte-identical blake2b input against golden vectors and reject if framing changes.

### F4 — Info **[RT][ART]** Baseline within budget; full equivalence gate blocked
`bench:tick` seed 1: standard p95 **17.421 ms**, realism p95 **0.834 ms** (500 ms budget), checksum **33.8787** unchanged. However `bun test tests/golden` fails at `catalogHash` (`e0adb84b…` committed [ART] vs `408500d4…` current [RT]) and `reference:check` fails on seed-2 profit drift. These are pre-existing artifact drifts; do not regenerate golden/reference as a shortcut.

## Guardrails respected
No value, draw, system order, or hash domain prefix changed; no audit folder touched; no generated or golden artifact edited.
