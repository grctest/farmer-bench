# Stage 7 — Fairness bundle

Question: does the stance label and separability verdict land in published fairness evidence?

## What works

- `FairnessModelEvidence.stance` is a mandatory knob: V1 fails when any model's stance is null/undefined or differs from the first model (`src/farmbench/validity/gates.ts#evaluateFairness`, lines ~700–760).
- `ValidityEvidence.stanceSeparability` is part of the evidence shape (`src/farmbench/validity/evidence.ts` lines 101, 158, 320) and is passed to `evaluateFairness` (`gates.ts` line 510).

## What is broken or missing

- The separability check is not fail-closed: `stanceSeparable = stanceSeparability === undefined || separable === true` (line 758). Since nothing in production computes the report (Stage 4), the check always resolves to 'not supplied' and never blocks. This contradicts the V1 fail-closed policy stated for missing evidence (`lat.md/validity.md#Independent verifiers`).
- `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` does not compute it, so a verifier cannot read a verdict from a real season's bundle (F1).

## Evidence

- Source-verified: `gates.ts` lines 696–770; `evidence.ts` lines 101, 158, 320.
