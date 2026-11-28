# Step 5 — Verify cache safety

NAV caching is identity-keyed and correct; the envelope hash cache still depends on an unenforced nested-immutability contract.

## Evidence

- **source-verified:** `src/farmbench/engine/facade.ts:42` `NAV_CACHE` WeakMap; `:372-383` `navSnapshot` caches by `run.state` identity; `:386-399` `snapshot` calls `navSnapshot` then `stateHash`, which delegates to `canonicalHashCached` (`core/canonical.ts:53-55`) and its identity-keyed subtree cache.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:583-585` computes `envelopeStateHash` with `canonicalStringifyCached`; `:590-612` `snapshotCached` keys the full snapshot only on `session.run.state` identity. A nested in-place write under the same root could reuse a stale subtree string.
- **runtime-probed:** `tests/unit/p0-canonical-persistence.test.ts:43-48` is meant to probe hash freshness but now fails: `createSession(run)` no longer mutates `run.state`, so `stateHash(run.state)` is unchanged. The test expects `not.toBe(before)` and receives the same hash.
- **runtime-probed:** no test exercises a nested in-place mutation followed by `envelopeStateHash`, so I2 is a latent invariant, not an observed stale digest.

## Proposed work

Rewrite the stale test to assert both halves (I1): `stateHash(run.state)` unchanged after `createSession`, and `stateHash(session.run.state)` different because of the added `marketRhythm` seam. For I2, either switch `envelopeStateHash` to non-cached `canonicalStringify`, or add a regression test that clones a state, mutates a nested field, and asserts the envelope hash changes; keep the cache only if the test proves freshness.
