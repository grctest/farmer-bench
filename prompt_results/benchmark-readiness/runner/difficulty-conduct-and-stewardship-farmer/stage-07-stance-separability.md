# Stage 07 — Stance separability

## Promise

`buildStanceSeparabilityReport` / `PERSONA_FALSIFICATION_REPORT` use `SEPARABILITY_THRESHOLD_PCT` rather than accepting untestable persona claims.

## Observed

`src/farmbench/runner/conduct.ts#SEPARABILITY_THRESHOLD_PCT = 50`. `buildStanceSeparabilityReport` rejects fewer than two samples, computes a feature signature per sample, counts distinct signatures and marks `separable` only when there are no duplicate groups and the percentage is at least the threshold.

Probe:
```
threshold 50
separability empty THREW RangeError separability needs at least two stance samples
separability {samples:2, distinct:2, pct:100, separable:true, dup:[]}
separability dup {distinct:1, pct:50, separable:false, dup:[["rule-keeper","helper"]]}
```

`buildStanceSeparabilityReport` has a live caller in `src/farmbench/validity/evidence.ts:290`. `PERSONA_FALSIFICATION_REPORT` is exported only through `public/ops-runner.ts` and has no production caller; it consumes the separability verdict and refuses `falsifiable` when any claims are unevaluated or falsified.

## Verdict

**Works.** Duplicate/shared conduct signatures fail separability even at exactly 50%, and empty samples throw.

## Fix

If persona falsification is intended as a gate, wire `PERSONA_FALSIFICATION_REPORT` into the validity evidence assembly; otherwise mark it API-only.
