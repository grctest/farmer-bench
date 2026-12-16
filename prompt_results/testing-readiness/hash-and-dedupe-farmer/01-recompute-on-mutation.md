# Recompute on mutation

## What the design promises

- `lat.md/persistence.md#Canonical state and persistence`: "`stateHash` delegates to `canonicalHashCached`, which serializes through the identity-keyed `canonicalStringifyCached` subtree cache."
- `lat.md/design-decisions.md#Immutable state`: the snapshot's `stateHash` comes from uncached `canonicalHash` so an in-place mutation is always detected; `canonicalHashCached` remains for immutable read paths only, and `FARMBENCH_VERIFY_CACHE=1` re-encodes cache hits and throws `CanonicalCacheMutationError` on drift.

The two committed docs contradict each other.

## What the code does (source-verified)

- `src/farmbench/engine/facade.ts#stateHash` (443-445) is `canonicalHash(state)` - uncached. The `design-decisions` statement is correct; `persistence.md` is wrong.
- `src/farmbench/core/canonical.ts#canonicalHashCached` goes through `canonicalStringifyCached`, a `WeakMap` subtree cache. `isCacheVerificationEnabled()` gates re-encoding of cache hits.

## Runtime probe

```
bun -e 'const o={a:1,nested:{b:2}}; const first=canonicalHashCached(o); o.nested.b=3;
        const second=canonicalHashCached(o); const fresh=canonicalHash(o); ...'
=> {"first":"acea907eeb4a","second":"acea907eeb4a","fresh":"ffd35dd77b6f","cachedStale":true}
```

The cached digest is stale after an in-place mutation; the uncached digest reflects it. This is the documented contract (callers must keep cached objects immutable), not a bug in `stateHash`.

## Verdict

The scored path is safe (uncached). The cached path is stale by design and only verifiable with an opt-in env flag. See findings F1/F2.
