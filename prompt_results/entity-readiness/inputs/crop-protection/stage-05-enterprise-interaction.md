# Stage 5 — Interaction with the enterprise

Result: **fully functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass. Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Pest pressure feeds yield through the thermal/pathway helpers | `src/farmbench/engine/pests.ts#pestDegreeDayPressure`, `#pestLossBand`, `#profileForCropState`; `src/farmbench/engine/agronomy.ts#pestPressureComponents` | source-verified |
| Treated versus untreated loss band is explicit | `src/farmbench/engine/pests.ts#pestLossBand` (per `lat.md/crops.md#Yield formation and stress`) | source-verified |
| Spray efficacy/resistance reach crop quality and sale gates | `src/farmbench/engine/crop-completion.ts` (spray completion path); `src/farmbench/engine/agronomy.ts` (669, 720); `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` | source-verified |
| PHI is a harvest gate derived from the same label | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (PHI branch); `src/farmbench/tools/work-order-label-checks.ts` legal-PHI block; `src/farmbench/engine/crop-completion-harvest.ts` (876) | source-verified |
| Dependent reads use persisted truth, not caller claims | `src/farmbench/engine/observe-views.ts#fieldDecisionProjection`; `src/farmbench/engine/observe-alerts.ts#pestProfileDisclosure`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Growing crop value enters both NAV bases | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`; `src/farmbench/engine/scoring.ts#computeNav` / `#FORCED_LIQUIDATION_HAIRCUTS` | source-verified |

## Complete trace

- **Public tool/action and schema:** the spray work order (`spray_field`), `scout_field`, `get_field_status`, `get_crop_guide`, sale tools (`sell_spot`, `sell_direct`, `settle_elevator`) and `get_nav_breakdown`. No separate "claim application" argument exists at sale: outlets read lot and field state.
- **Registration and availability:** spray tool as in stage 3; sale channels are engine-authoritative per `lat.md/tool-catalog.md#Markets and logistics`; all are subject to `availableToolsForState` phase/domain gates.
- **Handler:** `scout_field` publishes cost-ordered weed-ladder advice; `createSprayWorkOrder` records the ticket; harvest completion calls `applySprayWorkOrder` via `crop-completion.ts`; `crop-completion-harvest.ts` consult the label PHI stamp before a harvest is valued.
- **Engine mutation:** spray settlement writes `sprayApplications`, `sprayRateByProduct`, `sprayDamage`, `herbicideCarryover`, `weedSeedbank`, `rei`, plant-back stamps and residues; pest/agronomy helpers read these persisted stamps to compute `fieldMoaResistance` and pressure; `pestLossBand` separates preventable loss; `harvestToInventory` mints graded lots only from matured, valued stands.
- **Scheduler/Night caller:** `runScheduler` settles work orders; Night agronomy (`createAgronomySystem`) advances stands with the persisted quality product; Night inspection lottery reads recorded spray violations; `advanceWeedSeedbank`/`decayHerbicideCarryover` carry management history per `lat.md/crops.md#Soil`.
- **Persisted state and invariants:** `field.sprayRateByProduct`, `field.sprayDamage`, `field.herbicideCarryover`, `field.weedSeedbank`, `field.rei`, `field.plantBack*`, per-mode resistance, harvest summaries (`harvest-summary.ts#upsertHarvestSummary`, keyed `fieldId:cropId:yearIndex`), ledger postings; invariants in `state/invariants.ts` and `state/invariants-extra.ts` bound hygiene/carryover/inventory rows.
- **Observation/alert:** `observe-views.ts#fieldDecisionProjection` publishes persisted same-mode resistance beside the last spray record; `observe-alerts.ts#pestProfileDisclosure` labels provisional profiles; `FieldObservation.explain` carries yield limiters; `dealines`/alerts expose PHI/REI windows.
- **Ledger/NAV settlement:** spray expense posts to `crop_protection`; harvested lots price through `market-sale-paths.ts#settledLotPriceCents` (engine quote), never a caller label; growing stands enter `computeNav` through `growingCropValueCents` with the `FORCED_LIQUIDATION_HAIRCUTS` growing-crop haircut.
- **Exact source symbols:** `src/farmbench/engine/pests.ts#pestDegreeDayPressure` / `#pestLossBand`; `src/farmbench/engine/agronomy.ts#pestPressureComponents`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`; `src/farmbench/engine/scoring.ts#computeNav`.
- **Evidence class:** source-verified.

## Note on scope

Crop, soil, weather and labour are audited only where the spray action depends on them: scouting prerequisite, stage/GDD window, drift weather, REI labour block and PHI harvest gate. No unrelated enterprise mechanics are claimed.
