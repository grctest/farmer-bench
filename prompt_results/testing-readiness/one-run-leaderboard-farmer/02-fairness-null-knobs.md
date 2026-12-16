# Fairness knobs: null must fail closed

## What the design promises

- `lat.md/validity.md#Publication and validity`: all-null fairness knobs no longer satisfy V1.
- `lat.md/design-decisions.md#Evidence over claims`: V1 pins the seed-set commitment and every knob the model can see and requires an independent verifier to recompute the commitment.

## What the code does (source-verified)

- `src/farmbench/validity/gates.ts#evaluateFairness`:
  - `knobsSet(model)` requires `inspectionProbability`, `stance`, `difficulty`, `observability` and `perturbation` to be non-null/non-undefined for every model, and `knobsPresent` requires at least one model.
  - `commitmentVerified` requires a recomputed seed-set hash equal to the evidence's committed hash; with no verifier the recomputation is `null` and the gate fails.
  - `rulesBound` and `scoringBound` require recomputed rules/scoring hashes to match the committed ones and every model's rules hash.
  - Model hashes (start state, prompt, tools, settings) must match the first model's.
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` supplies `recomputeCommittedSeedSetHash`, `recomputeCommittedRulesHash`, `recomputeCommittedScoringHash` and `verifyFairness` from real inputs; `productionVerifiersSatisfied` additionally rejects a season commitment mismatch and non-uniform inspection/stance across models.

## Verdict

PASS. A null-knob evidence file fails V1 even when everything else is well-formed.
