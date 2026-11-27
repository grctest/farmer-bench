# Stage 6 — Verifier

Does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?

## What works

- `src/farmbench/validity/gates.ts#ValidityVerifiers:93-100` provides two optional hooks: `recomputeCommittedSeedSetHash` and `verifyArchive`. `evaluateValidityGates` calls them (lines 199, 212) and fails closed when a verifier is missing (`gates.ts:298-300,388`). **[source-verified]**
- V1 pins `perturbation` as a run knob and requires all models to share it (`gates.ts:295,313`), so two profiles in one fairness comparison are detected as non-comparable. **[source-verified]**

## What is broken / missing

- Neither verifier recomputes canonical state after re-running a perturbed profile. `verifyArchive` checks a stored archive root; `recomputeCommittedSeedSetHash` checks a seed-set commitment. There is no `verifyPerturbationRoundTrip` hook and no metamorphic relation for profile equivalence (`grep` over `src/farmbench/validity/**` finds `perturbation` only in `disclosure.ts` and `gates.ts` as a pinned knob). **[source-verified]**
- Therefore a silent canonical mismatch between `baseline` and `renamed` would not be caught by the gates. **[source-verified]**

## Fix

Add a third verifier `verifyProfileParity(baselineHash, renamedHash): boolean` (or a metamorphic relation `perturbation_roundtrip`) and require it in the evidence bundle; fail V1 closed when it is absent or reports a mismatch.
