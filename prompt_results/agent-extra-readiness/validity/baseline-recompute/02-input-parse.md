# Stage 2 - Input parse

## Are NAV and finalHash treated as claims to verify?

**By the recomputed gate, yes; by the parser, they are just data
(source-verified).**

`parseBaselineGateInput` (baselines.ts:147-203):

- requires a `baselines` array and a `survivalistNavBySeed` object;
- per row, requires `driverId` to be `null` or `cash_out` (after an audited
  cast), non-empty `seed`, finite `navCents`, string `finalHash`, string
  `outcome`;
- per seed, requires a finite survivalist NAV;
- otherwise throws `TypeError` (fail closed).

It does not validate hash format, sign of NAV, or that the seed is one the
engine supports. `evaluateRecomputedBaselineReleaseGate` re-runs the drivers and
compares the supplied values with measured ones, so a malformed-but-parseable
claim fails there (see stages 3-5) rather than being trusted.

## The bypass surface

`evaluateBaselineReleaseGate` (baselines.ts:210-237) accepts the same input and
only checks `heuristicNav > baseline.navCents`. It is exported on the ops
validity barrel (`src/farmbench/public/ops-validity.ts`), so a consumer can
still get a pass from supplied numbers without any rerun. Its only in-repo
caller is the recomputed gate (baselines.ts:281).
