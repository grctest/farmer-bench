# Path 1 — Recompute on mutation

**Verdict: GUARDED. `stateHash` and `canonicalHashCached` recompute from current bytes; no identity cache can serve a stale digest.**

## Intent

`lat.md/remediation-state.md#Canonical state and persistence` (lines 17-21) says `stateHash` recomputes the canonical hash so an in-place session mutation cannot leave a stale value, and that it delegates to `canonicalHashCached`. `lat.md/provenance-integrity.md#Canonical hashing` (lines 11-15) says `canonicalHashCached` simply delegates with no identity cache, while the subtree cache lives in the separate `canonicalStringifyCached`. `lat.md/design-decisions.md#Immutable state` (lines 31-33) repeats that `stateHash` uses the non-cached hash.

## Reality (source-verified)

- `src/farmbench/engine/facade.ts:397-399` — `stateHash(state) { return canonicalHashCached(state); }`; `snapshot()` calls it at `:385-393`.
- `src/farmbench/core/canonical.ts:53-55` — `canonicalHashCached(value) { return canonicalHash(value); }`, with the doc comment "Hashes canonical bytes with no identity cache, so in-place mutations are visible" (`:47-52`).
- `src/farmbench/core/canonical.ts:37-45` — `canonicalHash` hashes `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringify(value)}`; `canonicalStringify` (`:11-13`) calls `encode(value, new Set<object>())` with **no** cache argument.
- `src/farmbench/core/canonical.ts:25-27` — `canonicalStringifyCached` is the only cache-bearing entry point, passing `CANONICAL_STRING_CACHE` (declared at `:16`). It has no callers in `stateHash`.

## Observed effect

Mutating a field on the same `FarmState` object and then calling `stateHash` produces a digest of the mutated bytes: the WeakMap subtree cache is never consulted on this path. This is the successful outcome the prompt expects for check 1. **Source-verified only; no mutation probe was executed.**

## Classification

| Check | Class |
|---|---|
| `stateHash` recomputes after in-place mutation | guarded |
| `canonicalHashCached` bypasses identity cache | guarded (despite the misleading name) |
| Cached serialization used for hashing | absent by design |

**Runtime probe:** not run.
