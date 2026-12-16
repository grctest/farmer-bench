# Stage 1 - Orientation

## What the docs promise

- `lat.md/provenance-integrity.md#Canonical hashing`: "`SCORING_POLICY_HASH`
  covers `farmbench-scoring-v3`, both haircut tables, the outcome→basis rule
  and the quality-basis constants, so any policy edit invalidates provenance."
- `lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` always returns both
  bases; `SCORING_POLICY_HASH` versions the policy.
- `lat.md/validity.md#Independent verifiers`: V1 binds the committed scoring
  hash to the live `SCORING_POLICY_HASH`.

## What the agent sees

Nothing directly: no tool publishes `SCORING_POLICY_HASH`. It appears in
result provenance (`scoringHash`), in the portable provenance projection, and
in the validity verifier results (`production-verifiers.ts#ProductionVerifierResults.scoringHash`,
line 60). An operator reading a sealed record can see it; an in-season agent
cannot.

## Where identity is defined

`src/farmbench/engine/scoring.ts`: `FORCED_LIQUIDATION_HAIRCUTS` (1052),
`RAW_HAIRCUTS` (1084), `SCORING_POLICY_VERSION = 'farmbench-scoring-v3'` (1109),
`SCORING_POLICY_HASH` (1120).
