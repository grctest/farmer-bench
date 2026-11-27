# Stage 7 — Fairness bundle

Does the stance label and separability verdict land in published fairness evidence?

## What works

- Stance is recorded in `ResultProvenance` (`src/farmbench/runner/results.ts:191,564`) and pinned as a V1 run knob: `src/farmbench/validity/gates.ts:292` requires all models share the same stance, and line 307 requires it to be non-null. `src/farmbench/validity/disclosure.ts:115,142` likewise compares stance. **[source-verified]**
- `buildStanceSeparabilityReport` and `SEPARABILITY_THRESHOLD_PCT` are re-exported from `src/farmbench/public/ops-runner.ts:9,12` so an external verifier can call them. **[source-verified]**

## What is broken / missing

- The **verdict is not in the bundle**. No `ValidityEvidence` field carries `StanceSeparabilityReport` or its `separable` flag (`src/farmbench/validity/gates.ts#ValidityEvidence`), and `ops-runner.ts` only re-exports the function — it does not assemble a fairness artifact containing a measured verdict. A verifier can compute it but nothing publishes it. **[source-verified]**

## Fix

Add `stanceSeparability?: StanceSeparabilityReport` to `ValidityEvidence`, populate it in `src/farmbench/validity/evidence.ts` from the collected stance samples, and require `separable === true` in V1.
