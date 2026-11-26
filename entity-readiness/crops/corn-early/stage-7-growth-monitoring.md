# Stage 7 — Growth and monitoring (`corn_early`)

**Stage verdict:** Fully functional (technical support). Stand creation, Celsius GDD advance, stage gating, flowering forecast and status publication all run with the 1250 (or 1150 with the early SKU) target; vernalization is correctly irrelevant. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| `createCropStand` opens stand with 1250 target, base 10/upper 30, predicted flowering | source-verified | `engine/phenology.ts#createCropStand:202-251`, `#predictedFloweringDayFor:13`; caller `crop-completion.ts:640-659` | Pass |
| `gddForDay` is Celsius; °F-day conversion is ×1.8 not ±32 | source-verified | `engine/phenology.ts#gddForDay:254-277`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY:171` | Pass |
| `stageForGdd` stages planted→emergence→vegetative→flowering→grain_fill→mature | source-verified | `engine/phenology.ts#stageForGdd:280-294` | Pass |
| `advanceStandDayWithClimate` / `effectiveGddForDay` integrate GDD | source-verified | `engine/phenology.ts#advanceStandDayWithClimate:739`, `#effectiveGddForDay:709`; `agronomy.ts#quarterlyCropGdd:542-579` | Pass |
| `vernalizationProgress` correctly irrelevant for `corn_early` | source-verified | `agronomy.ts#quarterlyCropGdd:558-560` (`!vernalizationIncluded` returns plain thermal); `corn_early.json:9` | Pass |
| `dailyQualityProduct` stage/quality-gated | source-verified | `engine/phenology.ts#dailyQualityProduct:414-452`; caller `advanceCropStandTick:375-378` | Pass |
| `get_field_status` publishes population/emergence, stage, predicted flowering, water/N stress, next enabling tool | source-verified | `tools/registry/observability.ts:296-311` plus `observe-views.ts:1512-1558`; `predictedHarvestMoisture` missing for `corn_early` (CE-03) | Partial |
| Agronomy runs every tick and night closes the daily integral | source-verified | `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-41`, `#runTick:80`; `phenology.ts#advanceCropStandTick:370-410` | Pass |

## Full trace

**Public tool / action + exact schema.** `get_field_status` (observe, `*`, read-only, paged 25, accepts `field_ids`/`fieldId`, `include_zones`) — `observability.ts:182-362`. `get_observation` (observe, `*`) accepts `mode:'delta'|'full'` and publishes alerts/opportunities/deadlines (`tools/registry/observe.ts:263+`). `advance_one_day`/`end_phase` advance the clock. No tool directly mutates a stand; growth is engine-driven.

**Registration / availability predicate.** Registered once; `*` phase; read tools in `TOOL_REGISTRY`; observation rebuilt per round by the provider loop (`lat.md/tools.md:24`).

**Handler.** `getFieldStatus.invoke` reads `field.cropStand` (`:296-317`) and `predictedHarvestMoistureFor` (`:348-357`). `createAgronomySystem.run` computes gdd via `quarterlyCropGdd`, then `advanceFieldCrop` with daily quality inputs (`agronomy.ts:1290-1332`).

**Engine mutation.** Stand `gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityAccumulator`, `qualityHistory`, `biologicalYieldPerAcre`, `predictedFloweringDay` updated by `advanceCropStandTick` (`phenology.ts:321-410`). `stand.infectionPressure`, `etDeficitFactor`, `waterStressKyStage`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct` persisted (`phenology.ts:104-117`; `agronomy.ts:1277-1288`).

**Scheduler / Night caller.** Agronomy slot in `runTick` (`tick.ts:26-41`); night phase closes the accumulator, computes `seasonQualityIndex` and capped `biologicalYieldPerAcre` (`phenology.ts:374-410`).

**Persisted state + invariants.** CropStand is hashed; quality values bounded `[0,1]` and sensitivities must sum to 1 (`dailyQualityProduct:423-441`); `assertStateInvariants` checks stand quality ledger and sensitivities (`engine/state/invariants.ts:89`).

**Observation / alert.** `get_field_status` publishes `crop.id/stage`, `gddAccrued`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `emergedPlantsPerAcre`, `replantRecommended`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, soil N/P/K (`observability.ts:250-311`, `observe-views.ts:1512-1558`). `observe-alerts.ts:898-903` publishes leaf-wetness disease alerts. CE-03: no `predictedHarvestMoisture` for this crop.

**Ledger / NAV settlement.** Growing-crop value uses `growingCropValueCents` with `FORCED_LIQUIDATION_HAIRCUTS` as sole haircut authority (`engine/crop-valuation.ts`, `engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`). Stage advance itself posts no ledger entry; quality feeds harvest lot value (`crop-completion.ts:1152-1184`).

**Exact source symbols.** `engine/phenology.ts#createCropStand:202`, `#gddForDay:254`, `#stageForGdd:280`, `#advanceCropStandTick:321`, `#dailyQualityProduct:414`, `#effectiveGddForDay:709`, `#advanceStandDayWithClimate:739`, `#predictedFloweringDayFor:13`; `engine/agronomy.ts#quarterlyCropGdd:542`; `tools/registry/observability.ts#getFieldStatus:182`; `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor:111`.

**Gate assessment.** Exposed/Reachable/Executed/Effective: Pass. Observable: Partial (CE-03). Settled/Durable: Pass. Repeatable: not probed.
