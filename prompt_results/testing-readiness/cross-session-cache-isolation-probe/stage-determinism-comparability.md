# Stage: determinism and comparability

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | Result records and archive comparison. |
| Reachable | Yes (source-verified) | [[src/farmbench/validity/bundles.ts#compareRunArchives]]. |
| Executed | Not runtime-probed | - |
| Effective | Yes | Pure comparison; caches do not enter hashes. |
| Observable/recoverable | Yes | `sameRootHash`, `differences`, `identical`. |
| Settled/durable | Yes | Archive root hash is content-addressed. |
| Repeatable/economical | Yes | Sorted differences. |

## Per-stage trace

- **Same seed reproduces:** every stochastic draw is `(seed, stream, day, phase, index)`-addressed
  ([[src/farmbench/core/rng.ts#uniform]]); prefix memoization in `rng.ts` is keyed by the coordinate pair and is
  byte-identical to the uncached framing ([[lat.md/design-decisions.md#Determinism first]]).
- **Cache cannot change math:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]] returns
  `zoneMean` on a miss and the same value on a hit; a version bump only forces recompute. The module header states
  no RNG, wall-clock or `node:` imports.
- **Cross-seed isolation:** a different seed produces a different grid world and cache scope; `scope` is part of
  every key. Nothing keyed by seed is omitted from a cache key on the session path.
- **Archive comparability:** [[src/farmbench/validity/bundles.ts#compareRunArchives]] is pure and compares entry
  hashes plus root hash; it never mutates or re-executes. [[src/farmbench/validity/bundles.ts#detectAdapterDrift]]
  separates provider/model/settings/rules/catalog/scoring changes from a mere re-run.
- **Persisted state/invariants:** snapshot identity is re-verified on read
  ([[src/farmbench/persistence/persisted-json.ts#parsePersistedState]]).
- **Ledger/NAV:** caches never feed scoring; `navSnapshot` caches by state identity only
  ([[src/farmbench/engine/facade.ts#navSnapshot]]).

Conclusion: no cross-seed leakage or hash divergence was found from caching. The only cross-session effects are
process-wide invalidation and the world-less global cache (see findings), neither of which alters a hash.
