# Verification — Winter wheat

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Not functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row with vernalization + year_offset=1 flags |
| Reachable | Fail | default 365-day horizon cannot reach the offset harvest (WW-01) |
| Executed | Partial | work orders bind; cross-year harvest-window gate missing (WW-01) |
| Effective | Partial | vernalization scales GDD but is not a hard gate (WW-03); storage flag now propagated |
| Observable + recoverable | Pass | vernalization progress and multi-year horizon published |
| Settled + durable | Partial | settlement works within horizon; cross-year NAV unprobed |
| Repeatable + economical | Not verifiable | requires 730-day horizon; no A/B probe; low provenance (WW-04) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, crop JSON, grain-handling.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, crop-zones.ts, crop-quality.ts, harvest.ts, harvest-moisture.ts, calibrated-weather.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, grade-discounts.ts, tick.ts, market-system.ts, scoring.ts, ledger.ts, state/invariants.ts, clock.ts, tools/registry/*.ts

Callers searched: isStorageSensitiveCrop, legumeNCreditForCrop, refinedRotationQualityFactor, rotationPathogenPressure, settledLotPriceCents, contractSettlementMode, etDeficitYieldFactor, grainMoistureBandsForCrop, grainTestWeightBand, harvestGrade, headerCoversCrop, waterStressFactor (no caller), lodgingLossFactor (no production caller)

## Now-fixed / resolved items

- WW-02 **RESOLVED**: storage_sensitive mirror now covers winter wheat (`STORAGE_SENSITIVE_CROP_IDS` lists barley/canola/corn/corn_early/dry_bean/oats/sorghum/soybean/sunflower/winter_wheat (`catalog/crops.ts:250-261`) with a load-time flag/mirror assertion (`crops.ts:133-140`); `isStorageSensitiveCrop` is consumed by `crop-quality.ts#grainGradeAfterStorageDays` (`:1198,:1224,:1863-1872`) and `market-system.ts` (`:129`).)
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- `vernalizationProgress`/`vernalizationSatisfied` are published in `get_field_status` (`observability.ts:896-934`) — earlier missing-observation concern resolved.
- The cross-year harvest horizon is disclosed with an enabling tool (`observability.ts:1693-1707`) — discovery gap resolved, reachability gap not (WW-01).
- `fusariumTimingAdjustment` Feekes 10.5.1 window is live (`crop-completion.ts:1108-1127`); stubble/straw flags are live and straw-byproduct lots persist.

## What was NOT verified

No fixed-seed dispatcher probe (not authorized); runtime is **not re-probed** and no tool-call success is claimed. No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config, `lat.md/`, prompt, golden/reference artifact, or folder outside the eight assigned was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon, standard ruleset and seed results | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.

## Renewal verification

Renewed 2026-11-30 by source reads only. Exact source reads used:

- `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics:166 / #etWaterQualityCounterfactual:179 (callers observe-alerts.ts:1087, observe-views.ts:1950, observability.ts:868)`
- `src/farmbench/engine/weather.ts#dailyWeather:331 / #weatherYearFor:1478 / #CROP_COEFFICIENT_STAGE_BANDS:1499 / #cropCoefficient:1508`
- `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS:134 / #stageForStandGdd:563 / #solarGddModifier:1061`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:206-289`
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:37-163 / #FINAL_PLANTING_DAYS:952-961 / #MULCH_BONUS_CROPS:1087-1095 / #CONTRACT_DISCOUNTED_CROPS:1012-1037`
- `src/farmbench/engine/yield.ts#waterStressFactor:89 / #WATER_STRESS_KY:190-214 / #waterStressCropIdFor:217 / #continuousCornYieldFactor:336`
- `src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813 (now admits oilseed) / #rotationQualityCreditEligibleSuccessor:607`
- `src/farmbench/engine/agronomy.ts#fieldPestSuppression:509 / beneficials.ts#cropRelevantBeneficialSuppression:320 / #beneficialSuppression:345`
- `src/farmbench/engine/observe-alerts.ts:1087,2224 / tools/registry/observability.ts:636-665,868 / tools/registry/field-work.ts:755-774,1440-1514`
- `src/farmbench/catalog/data/crops/winter_wheat.json:48-100`
- `src/farmbench/catalog/crops.ts#cropCalendarWindow:269-281`
- `src/farmbench/tools/registry-work-order-harvest.ts:170-199`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.