# Findings and fixes

## F17-1 — Medium — Sharded/sync parity is not bit-identical by construction

- Severity: Medium
- Evidence class: source-verified (arithmetic; not run)
- File/symbol: `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline`
  (`:66-104`) → `src/farmbench/engine/spatial/parallel/shards.ts#mergeScalarPartials`
  (`:125-131`); compared against `kernels.ts#referenceNightClose` (`:60-76`) in
  `src/farmbench/validity/performance.ts` (`:441`).
- Why: float addition is non-associative. The sync path accumulates one running
  sum over the whole raster; the sharded path sums per-shard partials in key
  order. For `shardCount > 1` the two trees can differ in the last bits, so
  `Object.is` can be false even when the algorithm is "correct". The docs call
  it bit-identical, but that is only guaranteed at `shardCount === 1`.
- Exact fix: either (a) document the parity as exact only at 1 shard and use a
  tolerance (`checksumScalar`) elsewhere, or (b) make the merge reproduce the
  sequential order exactly (e.g. sum shards in contiguous index order with the
  same accumulation as the reference).
- Positive regression: a synthetic raster whose per-shard partials round
  differently must show the parity failure rather than a false pass.
- Negative regression: with the fix, all shard counts 1/2/4/8 agree exactly.

## F17-2 — Medium — No realism-heavy performance label

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE`
  (`:592-615`) and `#PERFORMANCE_BUDGETS` (`:34-49`).
- Why: budgets and baselines are generic (`grid_night_close`, `scoring_full`,
  …). Nothing distinguishes a `realism_v1` run from a `standard` run, so an
  optimization that "meets budget" by dropping a realism constraint is not
  detectable from the profile.
- Exact fix: add `realism_v1`-specific labelled cases (zones, grid tick,
  spatial nutrient readers) to `REQUIRED_PROFILE_LABELS` and `expectedP95Ms`,
  and compare `standard` vs `realism_v1` samples side by side.
- Positive regression: enabling realism without extra cost keeps the label within
  budget; dropping the constraint shows the standard-vs-realism sample as absent
  or cheaper in a way the gate flags.
- Negative regression: a genuine optimization passes both labels.

## F17-3 — Low — No before/after p95 pair in the parity evidence

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#NightCloseParity`
  (`:195-207`).
- Why: parity records reduction values and digests, not the measured p95 of each
  implementation, so a reviewer cannot see the cost of the optimized path.
- Exact fix: record `syncP95Ms`/`shardedP95Ms` alongside the digests.
- Positive regression: the artifact shows both timings and equal digests.
- Negative regression: an inflated sharded p95 is visible even if the digest
  matches.
