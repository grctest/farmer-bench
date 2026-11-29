# Stage 4 — Pest interaction (`predatory_mite` re-run)

**Stage verdict:** Partially functional — per-guild math source-verified against gray_leaf_spot; no paired seeded control run.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Target guild is published in the profile and catalogue (`beneficials.ts:49-56; observe.ts:299-308`). | source-verified |
| Reachable | Crop gate `beneficialTargetsCrop` checks the crop's relevant pests (`beneficials.ts:295-311`); cropId defaults to the planted crop. | source-verified |
| Executed | `releaseBeneficials` refuses an incompatible crop before any ledger write (`beneficials.ts:133-136`). | source-verified |
| Effective | `beneficialSuppression` narrows to active releases whose profile targets `gray_leaf_spot`; factor max(0.4, 1−0.25) = 0.750 feeds `fieldPestQuality`. | source-verified |
| Observable | `scout_field` quality uses the same factor (`field-work.ts:499-516`). | source-verified |
| Settled | Quality feeds harvest/grade settlement at `agronomy.ts:1120-1165`. | source-verified |
| Repeatable | A second field with no release keeps factor 1 because `beneficials` is field-scoped. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Guild/crop mapping | `pests.ts:127-139; beneficials.ts:295-311` | source-verified | Reproduces |
| Incompatible crop refused pre-charge | `beneficials.ts:133-136` | source-verified | Reproduces |
| Quality responds to release | `agronomy.ts:586-587,1120-1165` | source-verified | Reproduces at source level; runtime not re-probed |
| Control field unaffected | `field-scoped FieldState.beneficials` | source-verified | Structurally supported; no paired run |

## Analysis

`gray_leaf_spot` is a disease in `pests.ts` affecting corn, corn_early (disease guild); suppression applies to the damage multiplier regardless of pest kind. A release on a crop with no targeted guild returns `INCOMPATIBLE_BENEFICIAL` with no debit. The effect on harvested quality/yield is a source-level conclusion; no runtime comparison against an untreated field was authorized.

## Findings carried by this stage

BEN-04
