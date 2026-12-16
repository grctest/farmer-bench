# Stage 1 - Orientation

## What the docs promise

- `lat.md/design-decisions.md#Evidence over claims`: "V1 fairness pins the
  seed-set commitment and every knob the model can see (start state, prompt,
  rules, tools, settings, inspection, stance, difficulty, observability,
  perturbation) and requires an independent verifier to recompute the
  commitment."
- `lat.md/validity.md#Independent verifiers`: V1 fails closed without a
  verifier; a missing result fails closed.
- `lat.md/season-workflows.md#Planning`: `commitEffectiveSeedSet` "later
  fingerprints the full per-attempt seed set (not just base seeds) for V1
  fairness evidence".

## What the agent can see

**source-verified.** `FairnessModelEvidence` (gates.ts:51-64) is the documented
knob record: modelKey, seedSetHash, startStateHash, promptHash, rulesHash,
toolsHash, settingsHash, inspectionProbability, stance, difficulty,
observability, perturbation. `ValidityEvidence.v1` (gates.ts:229-234) adds
`committedSeedSetHash` and optional `committedRulesHash`/`committedScoringHash`.
The failure `evidence` string in `evaluateFairness` (gates.ts:804-809) names
which sub-check failed, so an operator sees `commitmentVerified=false`,
`rulesBound=false`, `fairness=unavailable` and so on.

## What is not visible

The agent playing a season does not see the fairness record: no tool publishes
`FairnessModelEvidence`, and the season CLI only prints the two commitments
(`seedCommitment`, `effectiveSeedCommitment`, season/cli.ts:336-338). Pinning is
an operator-side release concern.
