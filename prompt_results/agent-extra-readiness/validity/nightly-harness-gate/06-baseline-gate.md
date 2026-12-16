# Stage 6 - Baseline gate

## Is baseline regression evidence evaluated and fed into V1-V9?

**Two different "baselines" - keep them apart (source-verified).**

1. **Nightly baseline gate.** `collectVerifiedNightlyEvidence`
   (evidence.ts:277-292) derives `baselinePass` locally from the report:
   unblocked, examples >= 20,000, no example/metamorphic/end-to-end failures,
   all exploit margins held, all driver samples deterministic and in band. It
   then calls `nightlyEvidenceFrom(report, baselinePass)` (384-411), which
   recomputes `blocked` and sets `baselinePass = baselinePass === true &&
   blocked === false`. This is a self-consistent derivation from one run, not a
   comparison with a stored baseline.
2. **Operator baseline gate** (`src/farmbench/validity/baselines.ts`) - re-runs
   committed drivers. It is separate from V11 and is wired only through
   `--baseline committed` in the validity script.

`evaluateValidityGates` passes the nightly evidence into V11 via
`evaluateNightly` (gates.ts:619-643), which requires `blocked === false`,
`baselinePass === true`, positive integer examples and driver samples, and a
recomputation equal field by field.

## Verdict

V11 consumes the derived nightly baseline verdict. It does not consume a
*committed* nightly baseline, so "regression" means "violates an absolute
invariant or band", not "differs from last night".
