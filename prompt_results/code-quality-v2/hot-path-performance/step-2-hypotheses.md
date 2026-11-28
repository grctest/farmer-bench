# Step 2 — Hypotheses

Every hypothesis must be value-, order- and hash-neutral. Evidence: **[SRC]** unless noted.

## Closed hypotheses (previously reported, now resolved)
- **H-1 (was High)**: "Enable the subtree hash cache." `canonicalHashCached` was a no-op. **Now implemented**: `canonical.ts:55` hashes `canonicalStringifyCached(value)` with the same `farmbench-canonical-json-v1\0` prefix; `stateHash` consumes it. Cached parity is asserted by `zz-todo-v3-contracts.test.ts:1060,1066` [SRC] and the `wire-canonical-helpers` suite passes 8/8 [RT]; the larger `zz-todo-v3-contracts` file reports 37 pass / 1 fail, the failure being an unrelated CLI-leaderboard artifact case at `:793` [RT].
- **H-2 (was High)**: "Make session creation immutable before enabling H-1." **Now implemented**: `dispatcher.ts:379-388` clones `run`/`state` before defaulting; `createSession` no longer mutates the caller's `marketRhythm` seam. [SRC]

## Open hypotheses
- **H-3 (Medium)**: route `get_observation` through `cachedObservation`, then compute `rumours` outside the cached payload. The option set (seed, includeYesterday) is already the cache-key input, so the cached `buildObservation` payload is identical. [SRC]
- **H-4 (Medium)**: add `MAX_ROLLUP_ENTRIES` FIFO eviction to `cachedZoneMean` and prune deref'd `WeakRef`s in `liveRollupCaches`. Memo-only; no engine math or hash effect. [SRC]
- **H-5 (Low, optional)**: reuse a bounded module scratch buffer in `drawUniform` while byte-matching the blake2b input. Reject if framing changes. [SRC]

## Rejected hypotheses
Do not change draw counts, system order, hash domain prefixes, grid LOD semantics, or publish golden/reference artifacts to gain speed. Those would trade determinism for speed and are out of scope.
