# 03 — Policy identity: does the hash bind the version and both haircut tables?

## Contract

[[lat.md/provenance-integrity.md#Canonical hashing]] states `SCORING_POLICY_HASH` covers `farmbench-scoring-v4`, both haircut tables, the outcome→basis rule, and the quality-basis constants. [[lat.md/scoring.md#NAV and outcomes]] notes `SCORING_POLICY_VERSION` was bumped to v4 for the mark-to-market and refused-lot changes.

## Source trace

`src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` is a `canonicalHash({...})` over:

- `version: SCORING_POLICY_VERSION` (`farmbench-scoring-v4`)
- `forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS` (21 buckets; `inventory: 0.85`, `machinery: 0.75`, `structures: 0.5`, `land: 0.9`, `growing: 0.85`, ...)
- `holdingHaircuts: RAW_HAIRCUTS` (private; every bucket at 1)
- `outcomeBasis: { completed: 'holding', other: 'forced' }`
- `qualityBasis: { soilCentsPerAcre, standingCentsPerPoint, honeyGradeBookCents }`

Live callers of `SCORING_POLICY_HASH`:

| Caller | Use |
|---|---|
| `src/farmbench/season/attempt.ts` | `buildAttemptProvenance` → `scoringHash` in every attempt provenance |
| `src/farmbench/runner/results.ts` | `portableProvenanceFields`, `validateRunResultRecord` context |
| `src/farmbench/validity/production-verifiers.ts` | `recomputeCommittedScoringHash` for V1 |
| `src/_elysia/app/src/sessions/observation.ts` | game client finance desk `scoringPolicy` |

Live callers of `SCORING_POLICY_VERSION`: the hash itself, plus the web-observation block. `FORCED_LIQUIDATION_HAIRCUTS` is consumed by `scoreFarmRun`/`forcedLiquidationNav` through `navCore(state, FORCED_LIQUIDATION_HAIRCUTS, ...)`. `scoreFarmRun` itself does not import the hash; it consumes the same constant tables the hash is built from, and the hash travels in provenance at attempt boundary. That is the intended split: rules are constants, identity is derived from those constants.

## Runtime verification (`probe-01-orientation.seed1.ts`, `probe-04-version-binding.seed1.ts`)

- Reconstructed the exact policy input from the exported constants (`FORCED_LIQUIDATION_HAIRCUTS`, `SCORING_POLICY_VERSION`, `SOIL_QUALITY_CENTS_PER_ACRE`, plus holding=1 map) and recomputed `canonicalHash(policyInput)`.
- `hashMatchesReconstruction = true`: live hash is `17d63881635abad436da1bcf93ed4fb09615028eb666ee7e26e0062a97b88ecb` for both the constant and the reconstruction.
- Sensitivity: changing `version` to `farmbench-scoring-v5` changes the hash (`de649427...`); changing `forcedHaircuts.inventory` to 0.8 changes the hash; changing `holdingHaircuts.inventory` to 0.95 changes the hash.
- No source constant was edited to produce these results; the changed inputs are local objects.

## What works

- The identity is not cosmetic: it is a real, reproducible SHA-256 over the live policy inputs, and both haircut tables are inside it.
- A version bump changes the identity without any separate knob.

## Defect

- The agent tool surface does not expose this identity (see 01-orientation.md). Only the web game client renders it.

## Fix

- Surface `{ version, hash, forcedHaircuts, outcomeBasis }` in `get_observation` and `get_nav_breakdown`.

