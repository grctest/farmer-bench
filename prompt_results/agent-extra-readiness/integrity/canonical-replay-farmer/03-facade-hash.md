# Stage 3 — Facade hash

Does `stateHash` delegate to canonical hashing with no divergent path?

## Intent

`lat.md/provenance-integrity.md#Canonical hashing` names `src/farmbench/engine/facade.ts#stateHash` as the whole-farm-state hash; `lat.md/design-decisions.md#Immutable state` says `snapshot` caches by state identity because state is immutable; `lat.md/design-decisions.md#Hash order` says everything reaching a hash has fixed order.

## What works

- `src/farmbench/engine/facade.ts#stateHash:328-330` is a one-line delegate to `canonicalHashCached(state)` — there is no separate serializer or hashing algorithm in the facade.
- `src/farmbench/engine/facade.ts#snapshot:312-324` builds `RunSnapshot` with `stateHash(run.state)` plus a cached NAV view, keyed by state identity in `SNAPSHOT_CACHE`.
- **Probe (seed 1, probe A):** on the opening state `canonicalHash = canonicalHashCached = stateHash = snapshot.stateHash = 42f76096…` (`allEqual: true`). On a freshly created seed-1 run (probe C) the opening hash was `fb1aed98…` and all four paths agreed. So delegation is real on a non-mutated state.

## What is broken or missing

- **Delegate diverges after mutation.** Because `stateHash` calls the identity-cached `canonicalHashCached`, it stops tracking the true canonical bytes once any code mutates a hashed object in place. `createSession` (`src/farmbench/runner/dispatcher.ts:366-377`) is a live production caller of such mutation, and it is invoked by `runDispatcherNoopYears` (`src/farmbench/runner/dispatcher.ts` caller at `dispatcher-scripted.ts:78`) and season attempt execution. **Probe D (seed 1):** `stateHash` returned stale `7952f8be…` while `canonicalHash` returned `fb1aed98…` after `createSession` — `cachedStale:true`, `equalAfter:false`.
- The facade therefore violates the "single deterministic serialization feeds the state hash" guarantee in a reachable path: two consumers (facade snapshot vs manifest/replay) can disagree about the same live state. The docs' immutability premise (`lat.md/design-decisions.md#Immutable state`) is the only thing preventing it, and `createSession` breaks that premise itself.
- `navSnapshot` (`facade.ts:300-310`) deliberately omits the hash for prompt callers; that is fine, but it means an agent's NAV-only observation cannot carry the hash needed for orientation (see [01-orientation.md](01-orientation.md)).

## Fix

1. Change `stateHash` to `canonicalHash(state)` (uncached) or make `canonicalHashCached` invalidation-safe; add a regression test that `stateHash(s) === canonicalHash(s)` after `createSession(s)`.
2. Convert `createSession`'s `extendedSystems` patch into an immutable state replacement so the documented cache-by-identity contract holds.
3. If performance requires caching, key the hash cache by a content revision (e.g., state `schemaVersion`/tick) instead of object identity.

See finding F2 in [findings-and-fixes.md](findings-and-fixes.md).
