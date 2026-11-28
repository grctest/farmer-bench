# Recompute on mutation — hash-and-dedupe farmer

审计路径 1: `stateHash` and `canonicalHashCached` must reflect in-place changes, not a cached value.

## Intent (lat.md)

`lat.md/remediation-state.md#Canonical state and persistence` and `lat.md/provenance-integrity.md#Canonical hashing` describe hash recomputation. The current text says: "cached digests stay correct only because state updates never mutate a cached object in place" and "its identity-keyed subtree cache stays valid because state updates spread into new objects rather than mutating in place." So the immutability assumption is now explicit — but it is exactly the assumption the adversarial tactic violates.

## Current source

- `src/farmbench/engine/facade.ts:398-400` — `stateHash(state)` returns `canonicalHashCached(state)` (comment: "Hashes the current canonical state without a stale identity cache", now inaccurate for in-place mutation).
- `src/farmbench/core/canonical.ts:16-27` — `CANONICAL_STRING_CACHE` is a `WeakMap<object,string>`; `canonicalStringifyCached` passes it to `encode`.
- `src/farmbench/core/canonical.ts:100-101,160` — `encode` returns `cache.get(value)` for any object by identity and stores the encoded subtree at `:160`. The root object is cached too, so a mutated root returns its old string.
- `src/farmbench/core/canonical.ts:37-45` — `canonicalHash` still uses the uncached `canonicalStringify` and recomputes correctly.

## Observed state / rejection codes / score effect

- **runtime-probed (seed 1 via `createRun`):** hash before `09ca647bb41fb…c84e720f26`; after `state.finance.cashCents += 12345` the hash is **identical**; `canonicalHash(state)` (uncached) gives a different digest. A minimal standalone probe on a plain object gave cached-first == cached-after-mutation while `canonicalHash` changed.
- **source-verified:** no cache invalidation hook exists on the facade mutation seams; no version counter is consulted by `stateHash`.
- **Score effect:** a stale hash is persisted as `stateHash` in attempt manifests (`attempt.ts:609`) and used in snapshot dedupe decisions, so a mutated-then-committed state can reuse/derive from the wrong identity. No rejection code is emitted — silent divergence.

## Verdict

**FAIL — finding F-1 (HIGH).** Check 1 is violated on the exact tactic. The prior audit's "cannot produce a stale hash" conclusion is no longer valid after the recent caching change.

## Fix (proposal only)

Make `src/farmbench/engine/facade.ts#stateHash` call `canonicalHash` (uncached) instead of `canonicalHashCached`, or add an explicit cache-generation counter that `canonicalHashCached` checks and bump it from the facade's commit/mutation seams. Add a regression that mutates a field on the same state object and asserts `stateHash` changes, and align the facade comment with the chosen behavior. Preserve the `canonicalStringifyCached` optimization for internal callers that honor immutability.

**Evidence:** runtime-probed + source-verified.
