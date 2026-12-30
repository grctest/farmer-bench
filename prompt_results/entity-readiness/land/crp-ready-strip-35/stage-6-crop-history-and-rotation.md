# Stage 6 — Crop history and rotation

## Scope

Four-season field and zone history, rotation acceptance and penalties, diversity, and the repeated-corn and legume/cover credits on `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| History store | Pass | `src/farmbench/engine/field-history.ts#withFieldHistory` writes one row per crop-year, replaces the same-year row, and keeps the last four seasons. `withFieldHistoryOncePerCropYear` is used by harvest/crop completion paths; `withFieldAndZoneHistoryOncePerCropYear` is the zone-aware guard. | source-verified |
| Sequence and years since | Pass | `cropHistorySequence` and `yearsSinceHistoryCrop` are exported and used by `yield.ts` / rotation diagnostics. Same-year crops are stored once per crop-year. | source-verified |
| Rotation acceptance | Pass | `rotationAcceptance` computes `0.12 × (required − yearsSince)/required` plus `min(0.15, consecutiveYears × 0.04)` and multiplies by a 0.7 floor. The downward penalty is advisory by default (`policy: 'advisory'`) and becomes a refusal only under strict policy. | source-verified |
| Next-crop effect | Pass | `plantingRotationQuality` is called in both whole-field and zone planting handlers; its factor is folded into `seedQuality` on the plant work order, so a tight rotation reduces stand quality and therefore yield. `continuousCornFactorForHistory` additionally applies the 5–15% continuous-corn ceiling at harvest through `harvestedYield`. | source-verified |
| Repeated corn on CRP strip | Pass | Corn has a one-year interval. A prior-year corn row makes `yearsSince = 1`, `required = 1`, so the interval term is 0, while `consecutiveYears = 1` adds a 0.04 penalty; a third consecutive year adds the next 0.04 step and the harvest continuous-corn ceiling. | source-verified (arithmetic) |
| Legume / cover nitrogen | Pass | `crop-completion-harvest.ts` banks the published legume N credit for soybean/alfalfa/cover_mix into the soil; `crop-zone-commit.ts` does the same for zone harvest. `legumeNCreditForCrop` supplies the zone withholding/termination credit. This is live nitrogen, not a display label. | source-verified |
| Legume quality credit | Partial (zoned) | `legumePredecessorQualityCredit` gives a +2% quality factor only through the non-zoned branch of `plantingRotationQuality` (`field-history.ts:662-680`). `zonedRotationPenaltyFactor` returns the penalty alone, so a zoned CRP strip loses the credit (CRP-08). | source-verified |
| Diversity | Pass | `rotationDiversityIndex` returns `(distinct − 1)/(n − 1)` with empty history returning `undefined`; the advisory read reports the empty basis instead of a fabricated 1. | source-verified |
| Persistence and invariants | Pass | `fieldHistory` and `zoneHistories` are persisted on `FieldState`; `assertHistoryAndGradedLots` bounds each series to four years and checks chronological order/duplicates. Zone history mirroring on harvest now happens in the same completion write (`crop-zone-commit.ts#mirrorHarvestZoneHistories`), resolving the prior L-04 lag. | source-verified |
| Observation | Pass | `get_field_status` publishes `rotationPathogenPressure`; `rotationDiversityAdvisory` is available through the observation/queries; history remains visible through the field record. | source-verified |

## Outcome

**Partially functional.** Repeated corn is genuinely penalized, field/zone history persists across seasons, and legume/cover nitrogen credits are live. The zoned quality-credit omission (CRP-08) prevents full pass for the zone-enabled realism mode.

## Findings referenced

CRP-08. (L-04 is resolved and is not re-reported.)
