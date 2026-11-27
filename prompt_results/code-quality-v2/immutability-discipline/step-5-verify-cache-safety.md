# Step 5 — Verify cache safety

Confirm `snapshot` and `navSnapshot` still cache by state identity and return consistent values for the same state object.

## Source-verified cache implementations

- `src/farmbench/engine/facade.ts:42` — `NAV_CACHE = new WeakMap<FarmState, RunNavSnapshot>()`.
- `navSnapshot` (`:372-383`) returns the cached value when `NAV_CACHE.get(run.state)` hits; otherwise computes `navCents`/`navBasis` (`forced` when bankrupt, else `holding`) and stores it. WeakMap key is object identity — a new state object gets a fresh entry.
- `snapshot` (`:385-393`) calls `navSnapshot` for NAV, then computes `stateHash(run.state)` and returns clock/hash/NAV. It does **not** cache the whole snapshot object. `stateHash` (`:397-399`) uses `canonicalHashCached`, which delegates to non-cached `canonicalHash` (`core/canonical.ts:53-55`).
- `src/farmbench/runner/dispatcher.ts:294-300,587-612` — `snapshotCached` caches a full `RunSnapshot` keyed by `session.run.state` identity, using `envelopeStateHash` (`:580-584`) which calls `canonicalStringifyCached` — an identity-keyed **subtree** WeakMap (`canonical.ts:15-27,98-99,158`). `restoreSessionMutable` clears `session.snapshotCache = null` on rollback (`session-snapshot.ts:150`).

## Findings

1. **Documentation mismatch (F1):** `lat.md/design-decisions.md:29-33` says "`snapshot` caches by state identity"; the code caches only the NAV portion and recomputes the hash each call. Behavior is safe but slower than described; `lat.md/simulation.md:37` repeats the "snapshot read" invariant framing.
2. **Cache fragility (F2):** `dispatcher.ts#snapshotCached` keys only on the root state object. Because `canonicalStringifyCached` caches subtrees by identity, an in-place mutation of a nested object under the same root would return an envelope with a stale hash. Current source shows no such mutation (step 1), so this is a latent risk, not an observed bug. `facade.ts#stateHash` deliberately avoids this class of bug by using the non-cached hash.

## Proposed fixes

F1/F2 in [findings-and-fixes.md](findings-and-fixes.md).
