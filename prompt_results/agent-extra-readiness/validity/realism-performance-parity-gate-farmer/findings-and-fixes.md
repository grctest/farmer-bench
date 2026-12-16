# Findings and fixes - realism performance parity gate

## High

### H1. Ruleset parity runs only in `--self-check`

- Where: `src/farmbench/validity/performance.ts#checkRulesetParity`
  (performance.ts:434) is called only by `scripts/validity-gates.ts#runSelfCheck`
  (373); `--self-check` is not in `RELEASE_COMMANDS` (release.ts:120-190).
- Why it matters: the central claim "realism is an overlay that preserves the
  standard hash and NAV" is checked only in a command no release runs.
- Fix: add a `validity-self-check` release step, or fold `checkRulesetParity`
  into `--collect` and require its `pass` in `publishable`.

## Medium

### M1. Non-strict baseline comparison skips unlabelled realism cases

- Where: `comparePerformanceProfile` (performance.ts:753-757) `continue`s on
  an unknown label; the release collection uses it
  (validity-gates.ts:678).
- Fix: use strict mode or the `labelCoverage` check in the release path so a
  renamed/new realism label fails rather than disappearing.

### M2. Parity is scalar-only

- Where: `nightCloseShardedInline` returns one scalar and the profile compares
  `Object.is` on it (pool.ts:91-95; performance.ts:552-570).
- Why it matters: a shard-merge bug that cancels in the final sum is invisible;
  the per-count digests are digests of that same scalar.
- Fix: also hash the ordered partials (`mergeScalarPartials` input) per shard
  count and compare those, which is the actual unit of the merge contract.

### M3. `verifyNightCloseParity` has no live caller

- Where: `pool.ts#verifyNightCloseParity` (pool.ts:126-137), documented as
  uncalled in `lat.md/spatial-internals.md#Shards and reference close`.
- Fix: use it in the profile instead of re-implementing the comparison, or
  delete it to avoid two parity authorities.

### M4. `resampleFieldGridToCellM` has no live caller

- Where: `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM`, an
  exported helper for LOD resampling with no consumer in `engine/` or
  `scripts/` (`lat.md/spatial-internals.md#Level of detail`).
- Fix: wire it into the LOD downgrade path or mark it `@intentional-unwired`.

## Low

### L1. Profile artifact hash is non-deterministic

- Where: `generatedAt` is included in the hashed payload
  (performance.ts:695; validity-gates.ts:325).
- Fix: exclude the timestamp from the hashed portion.
