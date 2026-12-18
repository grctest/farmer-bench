# Stage 6 — Crop history and rotation memory

**Stage verdict: Fully functional** with one **Low caveat (L-04)** on zone-history mirroring. Field-level rotation memory persists across seasons and changes the next crop's quality/penalty; a legume/alfalfa/cover crop returns a real nitrogen and quality credit.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_field_status` / rotation advisory | order 1.5, phase `*` | Publishes `fieldHistory`, `rotationDiversityAdvisory`, `rotationAcceptance`, `plantingRotationQuality` inputs | `engine/observe-alerts.ts#fieldDecisionProjection`; `tools/registry/observability.ts` | source-verified |
| Exposed | `plant_field` / zoned planting / `terminate_crop` / `plant_intercrop` | required field+crop+seed units; `dry_run` enabled | `rotationAcceptance` verdict and `plantingRotationQuality` applied at booking; history written once per crop-year at harvest | `tools/registry-work-order-planting.ts:1514, 1537, 2112`; `registry.ts#REQUIRED_TOOL_ARGS:496–500` | source-verified |
| Reachable | `withFieldHistory` (last 4 seasons) | exported helper | `FieldHistoryEntry[]` bounded to 4; `withFieldHistoryOncePerCropYear` prevents duplicate same-year records | `engine/field-history.ts:24, 92`; `engine/crop-completion.ts:1616`; `engine/crop-operations.ts:1500` | source-verified |
| Executed | rotation math | pure helpers with live callers | `rotationAcceptance`: 0.12 × interval shortfall, 0.04/yr consecutive capped 0.15, floor 0.7; strict policy rejects with `ROTATION_REJECTED` + `plant_field` hint | `engine/field-history.ts#rotationAcceptance` (149–210) | source-verified |
| Effective | next crop changes | `plantingRotationQuality` seeds stand quality; `continuousCornYieldFactor` (5–15%) and `refinedRotationQualityFactor` price tight rotations | Repeated corn on `river_bottom_80` is penalised; a legume predecessor earns +2% (except canola) and `legumeNCreditForCrop` banks N once per crop-year | `engine/field-history.ts#plantingRotationQuality` (638+); `engine/yield.ts#continuousCornYieldFactor`; `engine/crop-quality.ts#refinedRotationQualityFactor`; `engine/crop-zones.ts#legumeNCreditForCrop` | source-verified |
| Effective | diversity advisory | `rotationDiversityIndex` returns `undefined` for empty history (no fabricated 1); `rotationDiversityAdvisory` publishes `empty-history` basis | Advisory read only | `engine/field-history.ts:214–247` | source-verified |
| Observable | zone/field history merge | `zoneHistoryKey = fieldId:zoneId`, bounded 4 seasons, `mergeFieldZoneHistoriesToField` latest per year wins | `zoneHistories` observable via `get_field_status` zone view in realism mode | `engine/field-history.ts:255, 346–434`; `engine/field-zones.ts` | source-verified |
| **Caveat** | zone-history lag | `withFieldZoneHistories` called only by `createFieldZones` (502) and `crop-zone-commit.ts#mirrorHarvestZoneHistories` (251, invoked 1120) | Whole-field `applyHarvestCompletion` writes only `fieldHistory`; a direct whole-field completion on a zoned field leaves `zoneHistories` one season stale | `engine/crop-completion.ts:1614–1625`; `engine/crop-zone-commit.ts:242–255, 1120` | source-verified caveat — **L-04 (Low)** |
| Settled | harvest history | `upsertHarvestSummary` keyed `fieldId:cropId:yearIndex`, retained 4 years, checked by `assertHarvestSummaryState` | Money-reconciled history enters year recap and scoring | `engine/harvest-summary.ts`, `state/invariants.ts#assertStateInvariants` | source-verified |
| Invariant | history bounds | `assertHistoryAndGradedLots`, `assertCropAnimalCareState` bound rotation history | Corrupt history fails at phase boundary | `state/invariants-extra.ts` | source-verified |

## Complete trace

- `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex` and `plantingRotationQuality` are exported from `field-history.ts` and consumed by the planting work-order tools (`registry-work-order-planting.ts`) and `crop-zones.ts`. `ROTATION_INTERVAL_YEARS` (crop-quality.ts:1680) sets 3 years for potato/sugar beet/dry bean/alfalfa, 2 for canola/sunflower, 1 for corn/soybean, 0 for cover mix.
- Repeated corn on `river_bottom_80` is penalised through the `rotationAcceptance.penaltyFactor` (floor 0.7) and `continuousCornYieldFactor` (5–15% ceiling); strict runs can reject the order with an enabling tool. A legume/alfalfa/cover predecessor returns a quality credit and a one-per-crop-year N credit (`legumeNCreditForCrop`, `residueFateNitrogenCreditKgHa`, `coverCropNitrogenCredit`) — live, not advisory.
- `withFieldHistoryOncePerCropYear` writes the persisted field series at final harvest; `assertHarvestSummaryState` reconciles the four-year recap. Zone series key by `fieldId:zoneId`, bound to four seasons, and merge into field history with the latest record per year winning.
- Low caveat L-04: `withFieldZoneHistories` has no caller in the whole-field completion path; only the zoned settlement (`crop-zone-commit.ts#mirrorHarvestZoneHistories`) and zone creation seed it. The tool layer fans out whole-field verbs on heterogeneous fields, so the practical lag is bounded, but a direct whole-field completion on a zoned field can leave per-zone history stale by one season. Source-verified asymmetry; runtime not re-probed.

## Findings for this stage

- **L-04 (Low)** — zone-history mirroring asymmetry; see `findings-and-fixes.md`.
- No Critical/High/Medium finding: field-level rotation memory is live and consequential from current source.
