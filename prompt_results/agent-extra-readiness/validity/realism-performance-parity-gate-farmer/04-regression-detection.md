# Stage 4 - Regression detection

**Question:** does a budget or profile comparison actually flag a regression when realism
domains activate?

**Short answer:** mechanically, a p95 above the committed baseline does fail the profile
comparison, and the release `--collect` step folds that verdict into `publishable`. But the
comparison has no notion of realism activation, the realism-heavy case is a synthetic kernel
detached from the live close, and the parity proof can be absent or self-attested. A
realism-caused regression is therefore indistinguishable from noise, and several regression
shapes pass silently.

Probe substitute (operator constraint): caller chains below instead of a `--seed 1` run.

## Contract read from the docs

- `lat.md/validity.md:19-25` - budgeted hot paths; `comparePerformanceProfile` compares against
  the committed baseline.
- `lat.md/validity.md:57-63` - the profile must pin metadata, judge p95 against the committed
  baseline, and fail on a shard-count parity mismatch; the parity verdict is a release-gate
  input.
- `lat.md/spatial-realism.md:31-37` - sharded Night close must be bit-identical to the
  reference.
- `lat.md/engine-support.md:69-75` - the zone/spatial readers that realism activates.

## What works

- `performance.ts#comparePerformanceProfile` (`:760-786`) fails when a required label is
  missing, appears twice, has no baseline entry, or exceeds `expectedP95Ms * 3`.
- It also fails when a parity entry it is given has `pass !== true`, and includes both values
  and digests in the message.
- `#comparePerformanceProfileStrict` (`:788-814`) additionally fails any sample label that is
  not in the baseline.
- `scripts/validity-gates.ts#runProfile` (`:280-333`) reports the profile, the baseline rows,
  the parity view and `labelCoverage`, and exits nonzero unless all three pass.
- `scripts/validity-gates.ts#runCollection` (`:679-687`) sets
  `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`, and the
  release workflow runs it.

## What is broken or missing

| Id | Finding | Severity |
|---|---|---|
| H-2 | The release-path parity comparison trusts optional, self-attested records | High |
| H-3 | The labelled grid case does not exercise the live Night close | High |
| M-8 | Ruleset parity cannot detect an inert realism implementation | Medium |
| M-9 | The grid baseline is uncalibrated and times one shard | Medium |
| L-7 | Default and strict comparison loops are duplicated | Low |

### H-2 - optional, self-attested parity

`comparePerformanceProfile` only inspects parity records that exist:

```ts
const parityEntries =
  sample.parities ?? (sample.parity === undefined ? [] : [sample.parity]);
for (const parity of parityEntries) {
  if (parity.pass !== true) failures.push(...);
}
```

`#requiredProfileFailures` checks labels and baselines only. Consequences:

- A profile where `grid_night_close` exists but has no `parity` field passes the release
  comparison.
- One parity entry (say, shard count 1) passes even though 2/4/8 were never checked.
- A record with `pass: true` but `syncValue !== shardedValue` or `bitIdentical: false` passes,
  because `pass` is trusted rather than recomputed.

The release path uses the non-strict comparison, so these are the checks that decide
`publishable`.

### H-3 - realism activation is not a dimension of the comparison

Nothing in `PerformanceProfile` records whether realism domains were active, and no comparison
conditions on it. `runPerformanceProfile` always constructs a realism run, and its grid case is
`syntheticNightCloseInput` through `nightCloseShardedInline`; the live close
(`grid-tick.ts#closeNightChunks` -> `closeDayCell`) is never measured. The opt-in live notice
compares a mismatched kernel configuration and does not gate anything. Therefore:

- a regression in the live grid close does not move any labelled p95;
- a regression in the multi-shard path does not move `grid_night_close` (timed at one shard);
- a regression that only appears when zones activate has no before/after pair to compare.

### M-8 - inert realism passes ruleset parity

As in stage 1: `pass` does not require the realism and control hashes to differ, so a no-op
realism implementation is reported as parity.

### M-9 - baseline slack

The 100 ms grid baseline over a 1,024-cell synthetic sum, with x3 tolerance, is far looser
than the measured full-year realism close per cell, so a large regression can stay under the
limit. Multi-shard timing is absent.

### L-7 - duplicated comparison loops

`:760-786` and `:788-814` are the same loop with one branch changed; a fix to one can miss the
other.

## How to fix

1. In the comparison, require the grid sample's `parities` to cover exactly
   `NIGHT_CLOSE_PARITY_SHARD_COUNTS`; recompute `bitIdentical` and `pass` from
   `syncValue`/`shardedValue`; reject inconsistent `workerCounts` and digests (H-2).
2. Measure the live Night close and record `realismDomainsActive` in the profile; compare a
   realism-on and realism-off pair under the same seed so a realism-specific regression is
   attributable (H-3).
3. Require `realismHash !== controlHash` when domains are active, and add a positive control
   (M-8).
4. Recalibrate the grid baseline from the live workload and time every shard count (M-9).
5. Collapse the two comparison functions into one `strict` flag implementation (L-7).
6. Use strict comparison on the release path, or make the default comparison reject unknown
   labels (currently only `--profile` is strict).
