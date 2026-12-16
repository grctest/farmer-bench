# Findings and fixes - fairness knob pinning

## Critical

### C1. V1 fairness verifier is never fed attempt manifests

- Where: `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (production-verifiers.ts:107) calls
  `fairnessRecomputationFromAttempts(input.attempts ?? [])`; the only callers
  omit `attempts`: `src/farmbench/validity/publish-gate.ts#verifierInputFromArgs`
  (publish-gate.ts:190-230) and `scripts/validity-gates.ts#productionInputFromArgs`
  (validity-gates.ts:510-531).
- Effect: `fairness` is always null, `fairnessVerified` is false
  (gates.ts:768-785), so V1 can never pass through the CLI even with a season
  seed. Fail-closed but indistinguishable from a real unfairness failure.
- Fix: add `--attempt-manifest <season.json>` (or read the season manifest via
  `readSeasonManifest`) and pass its attempt rows (`modelKey`, `seed`,
  `inspectionProbability`, `stance`) into `ProductionVerifierInput.attempts`,
  then cover it in `productionVerifiersSatisfied`.

### C2. Two incompatible V1 seed-commitment schemes

- Where: `src/farmbench/engine/season-seed.ts#commitSeasonSeed`
  (`sha256(salt NUL seed)`) is what
  `production-verifiers.ts#createProductionVerifiers` recomputes
  (production-verifiers.ts:118), while
  `src/farmbench/season/manager.ts#commitEffectiveSeedSet` produces a
  `canonicalHash({domain:'farmbench-effective-seed-set-v1', ...})` fingerprint
  that `lat.md/season-workflows.md#Planning` calls the V1 evidence.
- Effect: a V1 bundle built as documented can never verify.
- Fix: choose one scheme. Either make V1's `committedSeedSetHash` the base
  `commitSeasonSeed` digest, or add `recomputeCommittedEffectiveSeedSetHash`
  that rebuilds `commitEffectiveSeedSet` from the attempts and compare that.

## High

### H1. Fairness recomputation covers only 2 of 5 run knobs

- Where: `FairnessAttemptInput` (gates.ts:67-72) and
  `evaluateFairness` (gates.ts:768-785) compare only `inspectionProbability`
  and `stance`.
- Effect: difficulty, observability and perturbation are pinned only against
  `models[0]` of the submitted list, never against the run.
- Fix: extend `FairnessAttemptInput` with `difficulty`, `observability`,
  `perturbation` and compare all five.

### H2. `assertFairnessSettings` has no live caller

- Where: `src/farmbench/validity/disclosure.ts#assertFairnessSettings`
  (disclosure.ts:223); grep over non-test `src`/`scripts` shows only the
  definition.
- Fix: call it from `evaluateFairness` (or delete it and keep one authority).

## Medium

### M1. `observability`/`perturbation` are unvalidated strings

- Where: `FairnessModelEvidence` (gates.ts:62-63).
- Fix: narrow them to the published unions
  (`OBSERVABILITY_LEVELS`, `PERTURBATION_PROFILE_IDS`) and reject unknown
  values in `evaluateFairness`.

### M2. V1 evidence is not bound to run ids

- Where: `ValidityEvidence.v1.models` has no `runId`.
- Fix: add an optional `runIds` list and require each to appear in V2 outcome
  evidence.
