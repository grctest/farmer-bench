# Stage 7 — Fairness bundle

**Question:** does the stance label and separability verdict land in published fairness evidence?

## What works

- Stance is pinned in V1/disclosure (`gates.ts`, `disclosure.ts`) and `ValidityEvidence.stanceSeparability` is typed and copied by `buildValidityEvidence` when supplied (`evidence.ts:46,80-82`); `publish-gate.ts` builds evidence through the same function. So a verifier *can* read both once supplied. **[source-verified]**

## What is broken / missing

- The verdict is not actually supplied by any production path (F1): the deterministic evidence builder (`evidence.ts:138-149`) omits it, and no caller invokes `buildStanceSeparabilityReport`. V1 therefore reports `stanceSeparable=not supplied` rather than a measured verdict. **[source-verified]**

## How to fix

- Wire the stance sweep into the evidence assembly so `stanceSeparability` is populated before `buildValidityEvidence`, and assert in a test that a non-separable verdict fails V1 closed.
