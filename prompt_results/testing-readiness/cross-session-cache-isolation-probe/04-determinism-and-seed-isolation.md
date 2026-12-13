# Surface 4: determinism preserved and no cross-seed leakage

Objectives 4 and 5 - two runs with the same seed still produce identical state
hashes despite caching; changing a seed changes exactly the seeded streams, not
a stale cached value.

## Intended behaviour

`README.md`: "seeded draws across isolated random streams; the same seed
produces the same farm, byte for byte." `lat.md/core-primitives.md`: canonical
hashing is stable and locale-independent. `lat.md/validity.md`: cross-run
leakage breaks comparability.

## Source evidence

- RNG draws are stateless and coordinate-addressed:
  `src/farmbench/core/rng.ts#uniform:96-106`, `drawUniform:201-257`
  (`(seed, stream, day, phase, index)`).
- The module caches are seed-keyed:
  - `prefixCache` keyed by `JSON.stringify([seed, stream])`
    (`prefixBytes:140-173`, cache at 126).
  - `uniformCache` keyed by framed `seed, stream, day, phase, index`
    (`uniformCacheKey:182-199`, cache at 174, bounded by
    `MAX_UNIFORM_CACHE_ENTRIES` = 2048, eviction 245-252).
  Both are bounded, keyed by the full coordinate, and return exactly the
  uncached value.
- Canonical subtree cache: `src/farmbench/core/canonical.ts:16`, `39-46`,
  `120-131` - a `WeakMap` keyed by object identity. Cached entries are only
  reused for the same object; objects are never shared between sessions (restored
  state is `structuredClone`d, `facade.ts#restoreRun:267-277`), and the frozen
  catalog objects that *are* shared are immutable, so a shared encoding is by
  definition correct.
- Grid store keys include the seed: `grid-tick.ts#storeKey:365-367`
  (`${seed}::${fieldId}`).
- Session-scoped caches are keyed by state identity: `SNAPSHOT_CACHE...`
  (`dispatcher.ts:547-556`, `660-690`) and `toolNameCache` (1635-1665), both
  re-verified when `FARMBENCH_VERIFY_CACHE=1`.

## Assessment

**Pass for seeds.** No cache in the RNG, canonical or grid path can serve a
value computed under another seed: every key contains the seed or the object
identity of per-session state. Two runs with the same seed reproduce the same
canonical state because the caches are memo-only (same inputs -> same outputs)
and the engine has no wall-clock or `Math.random` input.

One caveat: the legacy world-less grid store (LOW-1) keys by seed+field id only,
so two *direct* (non-session) runs with the same seed but different catalogs or
soil could share raster entries. Sessions are unaffected because each owns a
world.

The machinery equipment view (MED-1) is catalog-scoped, not seed-scoped, so it
does not leak across seeds but can leak across catalogs.

`compareRunArchives` (`src/farmbench/validity/bundles.ts:29-72`) is the
comparison helper for independently seeded runs; it compares archive manifests
by path/size/hash and is source-verified to keep run identities separate
(`sameRunId`, `identical` requires equal run ids). It has no production caller
(see the catalog-pin probe).

Runtime not re-probed.
