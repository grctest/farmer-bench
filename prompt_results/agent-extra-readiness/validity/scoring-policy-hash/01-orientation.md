# Stage 1 - Orientation

Does an agent starting a 365-day season see the policy hash, version and
haircuts that define its scoring identity?

## Contract as documented

- `lat.md/provenance-integrity.md#Canonical hashing`: `SCORING_POLICY_HASH`
  pins the scoring policy; it covers `farmbench-scoring-v3`, both haircut
  tables, the outcome-to-basis rule and the quality-basis constants.
- `lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` is the single source of
  truth for NAV; it always returns both the holding and the forced-liquidation
  bases, and `FORCED_LIQUIDATION_HAIRCUTS` is the liquidation table.
- `lat.md/validity.md#Independent verifiers`: V1 binds the committed scoring
  hash to the live `SCORING_POLICY_HASH`.
- `lat.md/glossary.md#Glossary#State and scoring` documents the haircut
  examples an operator is expected to know.

## What the agent actually sees

Source-traced through the provider tool registry:

| Surface | Symbol | Policy identity shown |
|---|---|---|
| `get_nav_breakdown` | `src/farmbench/tools/registry/observability.ts#getNavBreakdown` (1447-1500) | Both basis sections with `components`, `memoOnly`, and `reconciliation.basisLabels` from `src/farmbench/engine/scoring.ts#navBasisLabels` (159-168). No hash, no version, no haircut factors. |
| `get_run_config` | `src/farmbench/tools/registry/foundation.ts#runConfigReport` (902-912) | `configId`, difficulty, observability, perturbation, raw `runConfig`. No scoring identity. |
| `get_season_manifest` | `src/farmbench/tools/registry/foundation.ts#invokeE2` (1044-1060), registry entry 257-264, phase `'*'` | If a manifest exists, attempts carry `runConfigIdentity.scoringHash` (`src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity` 46-54). No version, no haircut table. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (4389-4402) | `finance.navCents` and the basis implied by bankruptcy. No policy identity. |
| Dashboard | `src/_elysia/app/src/redact.ts#PROVENANCE_FIELDS` (26-45) | `scoringHash` as one flat, unlabeled provenance string - and only when a result record carries provenance. |

The haircut factors are only *indirectly* recoverable: `get_nav_breakdown`
publishes the holding and forced value of each bucket, so for any non-zero
bucket the factor is `forced / holding`. Buckets that are zero in one basis
(e.g. `environmentalQuality`, haircut 0 in the forced basis) cannot be recovered
this way, and nothing labels the result as a haircut.

## What works

- `get_nav_breakdown` is a live, read-only, every-phase tool with a reconciled
  dual-basis view. `navBasisSection` (`observability.ts` 1437-1445) attaches the
  basis label to each section, and `NAV_BUCKET_BASES` labels every bucket's
  valuation basis.
- `get_run_config` correctly reports difficulty, observability and
  perturbation from `src/farmbench/runner/run-provenance.ts#runProvenanceFromState`.
- The season manifest carries the scoring hash when one has been committed.

## What is broken or missing for an AI agent

- **SP-09 (Medium)**: no surface publishes `SCORING_POLICY_HASH`,
  `SCORING_POLICY_VERSION` or the haircut table. Orientation is by inference and
  source reading, not by reading the identity the agent is scored under.
- The version string has no reader outside the hash (`SCORING_POLICY_VERSION`
  occurs only in `src/farmbench/engine/scoring.ts`), so even an operator cannot
  map a sealed digest back to a named policy without the source tree.

## Fixes

1. Add a read-only `get_scoring_policy` tool (phase `'*'`) returning
   `{ version, hash, outcomeBasis, haircuts: { holding, forced }, basisLabels }`,
   sourced directly from `SCORING_POLICY_VERSION`, `SCORING_POLICY_HASH`,
   `RAW_HAIRCUTS` and `FORCED_LIQUIDATION_HAIRCUTS`. Or extend
   `get_nav_breakdown` with the same `scoring` section.
2. Surface the same object on the dashboard validity summary beside
   `provenanceFingerprint` (`src/_elysia/app/src/validity-summary.ts`).
3. Keep `get_season_manifest` but see SP-11 for seed redaction.
