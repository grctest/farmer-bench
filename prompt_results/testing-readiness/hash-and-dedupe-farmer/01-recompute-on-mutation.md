# Path 1 — Recompute on mutation

## Scope

`stateHash` and `canonicalHashCached` must reflect in-place changes, not a cached value.

## Design basis

- `lat.md/persistence.md#Canonical state and persistence` — `stateHash` calls `canonicalHash`
  directly (uncached); `canonicalHashCached` is an identity-keyed subtree cache kept for
  tests/benchmark comparisons and is `@intentional-unwired` in production.
- `lat.md/provenance-integrity.md#Canonical hashing` — cached digests are correct only while
  state is never mutated in place; `FARMBENCH_VERIFY_CACHE=1` makes the contract checkable
  and `createRun`/`restoreRun` deep-freeze state under that flag.
- `lat.md/design-decisions.md#Determinism first` — an in-place edit of a cached object leaves
  a stale digest; the verification flag throws `CanonicalCacheMutationError`.

## Source anchors (`source-verified`)

- `src/farmbench/engine/facade.ts#stateHash` (line 447): `return canonicalHash(state)` — no
  cache, recomputed from the current state bytes on every call.
- `src/farmbench/core/canonical.ts#canonicalHashCached` (line 81): hashes
  `canonicalStringifyCached(value)`, which reads `CANONICAL_STRING_CACHE`, a `WeakMap<object,
  string>` keyed on object identity.
- `src/farmbench/core/canonical.ts#isCacheVerificationEnabled` (line 29): true only when
  `process.env.FARMBENCH_VERIFY_CACHE === '1'`.
- `src/farmbench/core/canonical.ts#CanonicalCacheMutationError` (line 19): code
  `CANONICAL_CACHE_MUTATION`.
- `src/farmbench/engine/facade.ts#finalizeRun` (line 88): deep-freezes the opening state
  under the same flag.

## Observed state change (`runtime-probed`, seed 1)

| Step | Value |
|---|---|
| `stateHash(createRun({seed:'1'}).state)` | `779448e9…f7b1517` |
| `canonicalHashCached(state)` first call | same digest (cache populated) |
| In-place `state.finance.cashCents += 1` | state object identity unchanged |
| `stateHash(state)` after mutation | `7262b8c3…c8664ee7` (changed) |
| `canonicalHashCached(state)` after mutation, verify flag unset | unchanged — stale |
| `canonicalStringifyCached` after mutation, `FARMBENCH_VERIFY_CACHE=1` | throws `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`) |
| `createRun` under `FARMBENCH_VERIFY_CACHE=1` | `state` and `state.finance` deep-frozen; in-place write throws `TypeError` |

## Verdict for this path

- `stateHash`: **pass** — always recomputes from current state.
- `canonicalHashCached`: **documented divergence** — the cache returns the stale digest under
  the default configuration and detects the breach only with the opt-in verification flag.
  This is the documented immutability contract, recorded as F-02/F-03 in
  [findings-and-fixes.md](findings-and-fixes.md).

## Notes

- No score effect: hashing is read-only. The `run-manifest` canonical hash and the snapshot
  raw SHA-256 are the two documented hash families
  (`src/farmbench/validity/state-identity.ts#stateIdentity`); comparing them cross-family
  always fails, which is expected.

