# Stage 1 - Orientation

Does the agent see the policy hash, version and haircuts that define scoring identity?

## Intended contract

- `lat.md/provenance-integrity.md#Canonical hashing` (`:15`): `SCORING_POLICY_HASH` covers `farmbench-scoring-v3`, both haircut tables, the outcome→basis rule and the quality-basis constants, so any policy edit invalidates provenance.
- `lat.md/scoring.md#NAV and outcomes` (`:13`): the hash versions the policy; `FORCED_LIQUIDATION_HAIRCUTS` is the sole growing-crop haircut authority.
- `lat.md/validity.md#Independent verifiers` (`:67`): V1 binds the committed scoring hash to the live `SCORING_POLICY_HASH`.

## What works

- `SCORING_POLICY_VERSION = 'farmbench-scoring-v3'` and `SCORING_POLICY_HASH = canonicalHash({version, forcedHaircuts, holdingHaircuts, outcomeBasis, qualityBasis})` are exported (`src/farmbench/engine/scoring.ts:1141,1151-1160`).
- `FORCED_LIQUIDATION_HAIRCUTS` (`:1084-1110`) and the par holding table `RAW_HAIRCUTS` (`:1115-1138`) are both inside the hash.
- The hash is consumed by the season attempt provenance (`src/farmbench/season/attempt.ts:334`), the portable provenance projection (`src/farmbench/runner/results.ts:669`) and the production scoring verifier (`src/farmbench/validity/production-verifiers.ts:90,107`).

## What is broken or missing for an agent

1. **No discovery surface.** The hash and version are not exposed in the observation (`buildObservation`, `src/farmbench/engine/observe.ts:3336`) or in `farmbench --help` (`src/farmbench/cli.ts:20-67`); an agent cannot see which scoring policy a run uses.
2. **Haircut values are only visible in source or via the public engine barrel**; there is no `score_policy` tool.
3. **The documented coverage is broader than the code** (stage 3).

## How to fix

- Include `scoringPolicyVersion`/`scoringPolicyHash` in the run observation metadata and the CLI version output.
- Publish the hash coverage list next to the constant so it can be reviewed.

## Evidence class

Source-verified. Runtime not re-probed.
