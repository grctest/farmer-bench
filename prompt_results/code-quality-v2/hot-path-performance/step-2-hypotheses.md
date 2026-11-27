# Step 2 — Hypotheses

Each hypothesis states the exact work removed and why values/order are preserved. None was applied.

## H1 — Reuse the cached subtree serializer for `stateHash`

**Target**: `src/farmbench/core/canonical.ts#canonicalHashCached` (lines 53-55) and `#canonicalStringifyCached` (lines 25-27).

`canonicalHashCached` currently calls `canonicalHash` → `canonicalStringify(value)` with **no** `WeakMap`, even though `canonicalStringifyCached` already implements identity-keyed subtree memoization. Hypothesis: hash `canonicalStringifyCached(value)` with the same `farmbench-canonical-json-v${CANONICAL_VERSION}\0` domain prefix; unchanged child objects are not re-serialized.

**Why bytes are unchanged**: `encode()` produces byte-identical output with or without the cache (source-verified at lines 98-99, 158); the cache only short-circuits repeat visits to the same object identity. **Precondition**: cached objects must stay immutable. `src/farmbench/runner/dispatcher.ts#createSession` (lines 374-385) mutates `run.state.extendedSystems` in place, so enabling the cache today could serve a stale subtree. H1 is blocked until that mutation is removed or the cache is explicitly invalidated.

## H2 — Route `get_observation` through `cachedObservation`

**Target**: `src/farmbench/tools/registry/observe.ts:310` → `buildObservation`.

Hypothesis: call `cachedObservation(state, options)` instead. The cache is identity-keyed and bounded at 16 (source-verified), so a repeated read at the same state/options avoids a full observation build.

**Why values are unchanged**: `cachedObservation` calls the same `buildObservation` on a miss and returns the identical object on a hit. The tool additionally adds `rumours` from `seededBriefingRumours`, which is deterministic by seed/day and must stay outside the cached payload (compute after the cached observation is spread).

## H3 — Reuse per-draw suffix buffers in `drawUniform`

**Target**: `src/farmbench/core/rng.ts#drawUniform` (lines 180-214).

Hypothesis: replace the per-draw `new Uint8Array(prefix.length + 12 + …)` with a module-scoped scratch buffer plus explicit length, keeping the same `DataView` framing. This removes one allocation per draw. **Why values are unchanged**: the framed bytes are identical; blake2b input is unchanged. Lower priority than H1/H2 because the prefix cache already removes the dominant repeated work.

## H4 — Do not tighten `runTick` validation

`assertStateInvariants` on every tick is expensive but is a published determinality/comparability contract (`lat.md/simulation.md#Tick ordering`, `lat.md/invariants.md`). Hypothesis rejected: skipping validation would change failure semantics. No change proposed.

## Ordering constraint

None of H1-H3 may introduce concurrency. System order in `runTick` and key order in `encode()` (sorted via `compareCodeUnits`) stay fixed.
