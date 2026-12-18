# 01 - Recompute on mutation

Prompt requirement: `stateHash` and `canonicalHashCached` must reflect in-place changes, not a cached value (`lat.md/persistence.md#Canonical state and persistence`, `lat.md/provenance-integrity.md#Canonical hashing`).

## `stateHash` - recomputes (source-verified)

`src/farmbench/engine/facade.ts#stateHash` (443-445) is `canonicalHash(state)`, and `canonicalHash` (`src/farmbench/core/canonical.ts`, 68-70) serializes fresh with `canonicalStringify`. No identity cache is consulted. `snapshot` (`facade.ts`, 431-439) uses the same function, so the scored snapshot hash sees an in-place change.

Runtime probe (seed 1): `snapshot(a).stateHash === stateHash(a.state)` held after advancing one day.

## `canonicalHashCached` - returns a stale value by default (runtime-probed)

`src/farmbench/core/canonical.ts#canonicalHashCached` (78-80) hashes `canonicalStringifyCached`, whose `CANONICAL_STRING_CACHE` is a `WeakMap` keyed by object identity (17). On a cache hit the stored string is returned without re-encoding (124-135); verification with a fresh serializer happens only when `isCacheVerificationEnabled()` (`FARMBENCH_VERIFY_CACHE=1`, 29-31) is true.

Probe:

- `o = {nested:{b:2}}`; hash once; `o.nested.b = 3`; `canonicalHashCached(o)` returned the pre-mutation digest while `canonicalHash(o)` changed.
- With `FARMBENCH_VERIFY_CACHE=1`, the second call threw `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`).

This is the documented caller contract ("callers must treat cached objects as immutable", 36-39; `lat.md/design-decisions.md#Immutable state`), and the engine spreads on update. It is still an unenforced default-mode contract: nothing at runtime catches a caller that mutates a cached subtree.

## Read-time verification catches inconsistent state (runtime-probed)

After mutating `finance.cashCents` in place and committing, `RunStore.readSnapshotStates` threw `PersistedDataError` with code `INVALID_PERSISTED_DATA` ("ledger cash must equal the finance cash balance") from `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (341-359). A tampered state is rejected on read rather than returned.

## Doc mismatch

`lat.md/persistence.md` line 31 says "`stateHash` delegates to `canonicalHashCached`". The current source uses uncached `canonicalHash` (443-445). See finding F2.
