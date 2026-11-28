# Stage 6 — Verifier

**Question:** does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?

## What works

- `src/farmbench/validity/gates.ts#ValidityVerifiers:94-100` supplies `recomputeCommittedSeedSetHash` and `verifyArchive`; `evaluateValidityGates` uses them and fails V1/V3 closed when missing. `lat.md/validity.md#Independent verifiers` documents evidence recomputation. **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** there is no cross-profile state verifier. `ValidityVerifiers` exposes only the seed-set recomputation and archive verifier; no member re-runs a perturbed profile, and `src/farmbench/validity/**` mentions `perturbation` only as a pinned V1 knob (`gates.ts`, `disclosure.ts`). A silent canonical mismatch between baseline and renamed profiles would not be caught by any gate. **[source-verified]**

## How to fix

- Add `verifyProfileParity?: (baselineHash: string, perturbedHash: string) => boolean` to `ValidityVerifiers`, produce both hashes from a scripted profile sweep, and fail V1 closed when absent or false.
