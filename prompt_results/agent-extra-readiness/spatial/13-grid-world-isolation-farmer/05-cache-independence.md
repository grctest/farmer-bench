# Stage 5 — Cache independence

Question: warming a zone mean in A, does B compute its own value rather than hitting A's entry?

## What works

- **source-verified** `createRollupCache` returns a distinct cache object per call with its own `entries` Map and a unique `world-N` scope (`rollup-cache.ts:44-57`); `createGridWorld` creates one by default.
- **source-verified** `cachedZoneMean` keys include `zoneKeyFor(cache, field, zoneId, layer, version, strips)` (`:153-170`), and `gridIdentityFor(field)` maps each `FieldGrid` object to a process-local identity number via a WeakMap (`:111-125`) - so even two worlds with the same field id and geometry get different keys, stronger than the prompt's "key field/zone/layer/version only" suspicion.
- **source-verified** the entry is only a hit when `hit.version === cache.version`.
- **committed-artifact** `tests/unit/parallel-rollup-cache.test.ts` covers the cache behavior.

## Gaps

- `globalRollupCache` is shared by every caller without a world (`:202`), so non-session callers do share one cache.

## Fix

- None for sessions; document that the global cache is a fallback for world-less callers.

## Evidence

source-verified.
