# Stage 1 — Orientation

Does the agent see the policy hash, version and haircuts that define scoring identity?

## Design intent

- `lat.md/provenance-integrity.md#Canonical hashing` says `SCORING_POLICY_HASH` covers `farmbench-scoring-v3`, both haircut tables, the outcome→basis rule and quality-basis constants (`lat.md/provenance-integrity.md:15`).
- `lat.md/scoring.md#NAV and outcomes` names `SCORING_POLICY_HASH` as the policy version and `FORCED_LIQUIDATION_HAIRCUTS` as the liquidation basis (`lat.md/scoring.md:11-13`).
- `lat.md/validity.md#Independent verifiers` says V1 binds the committed scoring hash to the live hash (`lat.md/validity.md:67`).

## Trace

- `buildObservation` (`src/farmbench/engine/observe.ts:2931`) surfaces farm state and NAV, not `SCORING_POLICY_HASH`, `SCORING_POLICY_VERSION` or the haircut table.
- The identity is consumed by provenance and verifiers instead: `src/farmbench/season/attempt.ts:334`, `src/farmbench/runner/results.ts:669`, `src/farmbench/validity/production-verifiers.ts:90,107`.

## Gate

Exposed to operators/verifiers, not to the in-season agent. Arguably correct (the agent gets NAV, not policy internals); recorded as SCORE-04.
Evidence class: source-verified.
