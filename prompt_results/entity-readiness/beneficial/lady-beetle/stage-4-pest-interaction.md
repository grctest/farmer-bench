# Stage 4 - Pest interaction

Verdict: **Partially functional** (source-verified; LB-01 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Target gate | Release only on a crop with a targeted guild | `beneficialTargetsCrop` intersects profile targets with `cropRelevantPestIds(cropId)`; soybeans have `soybean_aphid` | `src/farmbench/engine/beneficials.ts` (310-326); `src/farmbench/engine/pests.ts` (363-374) |
| Suppression | Active release lowers the aphid factor | Strongest efficacious release gives `max(0.4, 1 - 0.35) = 0.65` | `beneficials.ts#beneficialSuppression` (360-383) |
| Settlement application | Factor reaches the harvested quality | `fieldPestQuality` applies `withBeneficials` to the pest quality | `src/farmbench/engine/agronomy.ts` (1033-1034, 1663-1706) |
| Conditionality | Applied for every pest present | Settlement passes only `[settledProfile.id]`; `profileForCropState` selects one profile by highest kind pressure | `agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561) |
| Control field | Release-free field unaffected | Suppression is field-local over `field.beneficials`; an unreleased field returns exactly 1 | `beneficials.ts#cropRelevantBeneficialSuppression` (335-357) |
| Yield/grade | Quality feeds harvest | `pestQ` is passed as `pestQuality` into `advanceFieldCrop` | `agronomy.ts` (1987) |

## Trace

The suppression multiplier is real and consequential **when** the soybean field's settled profile is `soybean_aphid`: the aphid guild is the only guild the single-profile settlement models that day, and the release cuts its damage by 35%. On a soybean field whose highest-pressure guild is a disease (`white_mould`) or another pest, `profileForCropState` returns that profile, `fieldPestSuppression(..., [settledProfile.id])` narrows to it, and `beneficialSuppression` returns 1 for the non-target pest: the paid release has no settlement effect while aphids may still be present. The scouting path (`field-work.ts` 789) uses the same single profile, so the prospective read agrees with settlement, but the release tool result (`field-work.ts` 1786-1791) computes `suppression` with the release's target ids instead and therefore reports 0.65 even when settlement will ignore it.

## Findings

### LB-01 - Settlement applies the release only when the settled profile is the target (Medium)

- Severity: Medium (hidden state / material agent friction; potentially economically misleading). Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791); `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` (335-357).
- Why: `activePestIds` is a single settled profile id. A release targeting a guild that is present but not the dominant profile contributes nothing at harvest, and the tool result does not disclose this condition. The agent cannot tell from the result whether the suppression it was shown will settle.
- Fix: pass every guild with active pressure (or apply the per-guild factor before profile selection) instead of `[settledProfile.id]`, or state in the result that suppression applies only when the settled profile matches a target and return the current settled profile id.
- Positive regression: soybean field with both aphid and white-mould pressure above threshold and an active lady-beetle release -> harvested pest quality reflects the aphid suppression regardless of which profile settles.
- Negative regression: field with no release -> identical quality to today; a release with no target guild present -> factor 1 and no claim of suppression.

## Regression scenarios

- Positive: two identical soybean fields, one released, same seed/day -> released field's `fieldPestQuality` is strictly higher when the aphid profile settles.
- Negative: same pair on a corn field -> release refused with `INCOMPATIBLE_BENEFICIAL` before any charge.
