# Gate 2 — Immediate and stateful

> Required proof: the first effect changes persisted stand, field/stress, work-order or lot state.

**Verdict: Pass.**
Run identity: seed 1, `realism_v1` resolved, `full` observability, detail `individual` resolved (requested `herd`), `baseline` perturbation, `standard` difficulty, `pragmatist` stance, 365 days. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `terminate_crop`, `store_grain`, `dry_batch`, `sell_spot` (see Gate 1). |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; all are open to the opening farm. |
| Handler | Work-order creation handlers listed in Gate 1. |
| Engine mutation | Planting: `#applyPlantCompletion` persists `cropStand` with `gddTarget` (clamped around 1300, `#clampVarietyGddTarget`), `plantingFitness`, `yieldPotentialPerAcre`, valuation terms. Agronomy: `#applyCropNutrientUptake` draws soil N/P/K and `#advanceFieldCrop` writes `gddAccrued`, `dailyQuality`, `cumulativeQuality`, `qualityHistory`, `biologicalYieldPerAcre`, `waterStressKyStage`, `etDeficitFactor`. Harvest: `#applyHarvestCompletion` writes the `sorghum` lot and clears the stand. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/market-system.ts` Night storage pass. |
| Persisted state | `field.cropStand` (cropId `sorghum`), `qualityHistory` rows, `stand.soilNutrientUptakeKgHa`, soil pools, `field.weedSeedbank`, inventory lot `productId: 'sorghum'` with moisture/test weight/grade, `storageQuality` stamp, notices, ledger. |
| Observation/alert | Field observation publishes `waterStressKyStage`, `etDeficitFactor`, `waterStressKy`, frost-escape projection and the sorghum water/N stress block (`src/farmbench/tools/registry/observability.ts`). |
| Recovery action | Replant/terminate after failure, dry/aerate, dispose refused lots. |
| Buyer/disposal gate | Sale paths in Gate 8. |
| Ledger/NAV settlement | Seed cost at planting, harvest lot book value, sale cash (`#sellSpotLot`), storage loss postings in `src/farmbench/engine/market-system.ts`. |
| Exact source symbols | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/state/invariants.ts#assertCropStands`. |
| Evidence class | source-verified. |

## First persisted mutation per omission

| Omission/trigger | First persisted mutation | Evidence |
|---|---|---|
| Jul 5 planting | `cropStand.plantingFitness` includes the calibrated late factor × 0.7 void factor (`#applyPlantCompletion` lines around `plantingFitness`/`lateInsuranceFactor`) | source-verified |
| Drought at boot | `cropStand.etDeficitFactor` and `waterStressKyStage: 'overall'` in telemetry; daily quality product falls with `1 − 0.65·(1−ETa/ETm)` | source-verified |
| Heat above 38 °C at flowering | `floweringHotDays` and `floweringHeatFactor` written into the stand (`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` → `#floweringHeatYieldFactor`) | source-verified |
| Frost before maturity | `cropStand.stage = 'failed'`, `dailyQuality = 0`, `deathCause: 'frost'`, `cumulativeQuality ≤ 0.02` (`src/farmbench/engine/agronomy.ts` failed-stand branch) | source-verified |
| Wet harvest | Lot `moisturePct` and `grade: 'high moisture'` (ceiling 14%), plus `wetHoldingHours`/`wetHoldingLimitHours` when above 13.5% (`#withWetHoldingClockAtHarvest`) | source-verified |
| Wet bin | `storageQuality.storedDay`, Night `quantity`/`valueCents` shrink, `storageLossPct`, `SILO_HEATING` notice, losses/inventory ledger entry | source-verified |
| Never harvest | `cropStand` survives day 365 (only perennial stands are cleared at day-365 Night, `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`); planting is refused `FIELD_OCCUPIED` until harvested/terminated | source-verified |

No omission is a notice-only path: each changes a persisted numeric or record field that later settlement reads.
