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
- Re-verified: `kernels.ts:60-76` (sequential `acc`), `shards.ts:125-131`
  (sorted-partial merge), `performance.ts:433-456` (`Object.is` per shard
  count) (source-verified, arithmetic only). A concrete counterexample exists:
  partial sums `[1e16, 1, 1]` give sequential `1e16` but sharded
  `1e16 + 2 = 10000000000000002` (ulp at 1e16 is 2). The failure direction is
  fail-closed: a mismatch blocks release and emits an opt-in live notice; it
  cannot let a regression through.
- Fix assessment: Valid as written. Option (b) is the one that preserves the
  advertised "bit-identical" contract; option (a) can reuse the existing
  `checksumScalar` (`kernels.ts:96-98`), which `verifyNightCloseParity`
  (`pool.ts:134-145`) already implements but nothing calls.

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
- Re-verified: `performance.ts:34-49,592-615` (no realism label in either
  authority); `scripts/validity-gates.ts:298-303` (coverage derived from
  `PERFORMANCE_BASELINE` keys) (source-verified).
- Improved fix: `REQUIRED_PROFILE_LABELS` is dead - nothing reads it - so
  adding ids there changes nothing. Add the realism labels to
  `PERFORMANCE_BASELINE.expectedP95Ms`, emit the paired `standard` /
  `realism_v1` samples from `runPerformanceProfile`, and enforce label
  coverage in `runCollection` (currently absent, the same gap as
  performance-budget-gate F14-2).
- Improved positive regression: the `realism_v1` sample missing makes both
  `--profile` and `--collect` fail.
- Improved negative regression: both labels present and within tolerance pass.
- Cross-report: coordinate with performance-budget-gate F14-2 so the coverage
  assertion is implemented once; do not add two competing label lists.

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
- Re-verified: `performance.ts:195-207` (`NightCloseParity` carries values,
  digests and worker counts, no timings) (source-verified).
- Improved fix: note that the profile times only the sharded close at its
  default shard count of 1 (`performance.ts:466-473`) and never times
  `nightCloseSync`, so a real `syncP95Ms`/`shardedP95Ms` pair requires timing
  both implementations at each entry of `NIGHT_CLOSE_PARITY_SHARD_COUNTS`.
- Improved negative regression: an inflated sharded p95 at shard count 4 is
  visible even when all digests match.

## New findings (enhancement pass)

## NEW-01 - Low - `REQUIRED_PROFILE_LABELS` has no consumer

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/performance.ts#REQUIRED_PROFILE_LABELS`
  (`:607-615`); alternative authority
  `scripts/validity-gates.ts#runProfile` (`:280-303`).
- Why: a repo-wide grep finds only the declaration. `runProfile` derives
  `expectedLabels` from `Object.keys(PERFORMANCE_BASELINE.expectedP95Ms)`
  instead, so the exported constant is a second, unenforced label authority
  that can drift from the baseline (and the F17-2 fix would be added to the
  wrong one).
- Exact fix: make `runProfile` (and the new `runCollection` coverage check) use
  `REQUIRED_PROFILE_LABELS`, or delete it and keep `expectedP95Ms` as the only
  authority.
- Positive regression: removing a label from the baseline makes coverage fail.
- Negative regression: complete profile still passes; no runtime change.

## NEW-02 - Low - `verifyNightCloseParity` is exported but never called

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity`
  (`:134-145`).
- Why: it is the existing checksum-based (6 dp) parity helper - exactly option
  (a) of F17-1 - but nothing calls it; the profile re-derives parity with raw
  `Object.is` (`performance.ts:441`) and the live notice re-derives it with
  `===` (`grid-tick.ts:1028`). Three parity implementations, one of them dead.
- Exact fix: route the profile and the live notice through one helper (use
  `verifyNightCloseParity` for the tolerant variant, or add an exact variant
  beside it), or delete it.
- Positive regression: the helper and the profile agree on a deliberately
  non-associative raster.
- Negative regression: identical reductions still report identical.

## NEW-03 - Medium - `--profile` exit code ignores the p95 baseline comparison

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `scripts/validity-gates.ts#runProfile` (`:278-319`);
  `src/farmbench/validity/performance.ts#comparePerformanceProfile`
  (`:623-649`).
- Why: `comparison` is computed at `:279` and embedded in the artifact, but
  `pass` is `labelCoverage.pass && parityView.pass` (`:311`), so a p95 breach
  exits 0. This is the regression-detection stage failing open in the one
  command a developer runs to inspect a regression.
- Exact fix: `pass: comparison.pass && labelCoverage.pass && parityView.pass`.
- Positive regression: an inflated p95 exits 1 and names the label.
- Negative regression: an in-tolerance profile exits 0.
- Cross-report: same defect as performance-budget-gate NEW-01, which is the
  canonical ID.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F17-1 | Confirmed (arithmetic counterexample added; fix direction clarified) |
| F17-2 | Confirmed; fix corrected (`REQUIRED_PROFILE_LABELS` is unenforced) |
| F17-3 | Confirmed; fix completed (measure both implementations per shard count) |
| NEW-01 | New - Low - dead `REQUIRED_PROFILE_LABELS` |
| NEW-02 | New - Low - dead `verifyNightCloseParity` |
| NEW-03 | New - Medium - `--profile` ignores `comparison.pass` (canonical: performance-budget-gate NEW-01) |

Counts: confirmed 3, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 3. Verdict unchanged: Partially functional.
