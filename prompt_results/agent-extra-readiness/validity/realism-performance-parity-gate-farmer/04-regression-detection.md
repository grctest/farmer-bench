# Stage 4 - Regression detection

## Does a budget or profile comparison actually flag a regression when realism domains activate?

**The profile comparison does; the absolute budget suite is outside the release
(source-verified).**

- Profile: each p95 above `ceil(baseline * 3)` is a failure
  (performance.ts:758-761), and a parity mismatch is a failure
  (744-752). `runCollection` makes `performanceParity.pass` part of
  `publishable` (validity-gates.ts:684-685), so a realism-domain slowdown or a
  shard-merge divergence blocks the release step.
- Budgets: `runPerformanceSuite` failures only reach `runSelfCheck.pass`
  (validity-gates.ts:395-403), and `--self-check` is not a release command.
- Ruleset parity: `checkRulesetParity` likewise only in `--self-check`.
- The parity verdict compares only scalar values, not the full grid state; a
  divergence that cancels out in the final scalar would not be caught. The
  per-shard digests (`hashF32` of each shard value) narrow but do not close that
  - both sides are reduced to one scalar per shard count.

## Verdict

Regression detection is live for p95 baseline breaches and scalar parity
mismatches in release; it is advisory for the absolute budgets and ruleset
parity.
