# Verification — Oats

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row; 2.5 bu/ac seed rate and 32 lb/bu profile |
| Reachable | Pass | standard phase/capacity/cash gates |
| Executed | Pass | work orders bind and mutate stand/soil |
| Effective | Partial | mulch/Ky/credit live; soil gate (F-OAT-02) and grade (F-OAT-03) drift; straw income early (F-OAT-01) |
| Observable + recoverable | Pass | stage, stress and drydown published |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no oats-only A/B; advisory helper (F-OAT-04) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, crop JSON, grain-handling.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, crop-zones.ts, crop-quality.ts, harvest.ts, harvest-moisture.ts, calibrated-weather.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, grade-discounts.ts, tick.ts, market-system.ts, scoring.ts, ledger.ts, state/invariants.ts, clock.ts, tools/registry/*.ts

Callers searched: isStorageSensitiveCrop, legumeNCreditForCrop, refinedRotationQualityFactor, rotationPathogenPressure, settledLotPriceCents, contractSettlementMode, etDeficitYieldFactor, grainMoistureBandsForCrop, grainTestWeightBand, harvestGrade, headerCoversCrop, waterStressFactor (no caller), lodgingLossFactor (no production caller)

## Now-fixed / resolved items

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- The 2.5 bu/ac seed rate is converted at 32 lb/bu (`seed-populations.ts#SEED_BUSHEL_CROP.oats` + `core/units.ts#BUSHEL_WEIGHT_POUNDS`), not a per-seed default.
- The oat grain-handling profile (32 lb/bu, 12.5-13% ideal, 12-13% safe, 16% severe) is present in `grain-handling.json`.
- `small_grain` Ky is explicit and consumed (`yield.ts#WATER_STRESS_KY.small_grain` overall 1.0 / boot_anthesis 1.3).
- `food_grade_oats` resolves to an approved SKU (`specialty-contracts.ts:733`); `oats` is in `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1001`).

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
- `src/farmbench/engine/timing-curves.ts:347-353,401`
- `src/farmbench/engine/crop-operations.ts:1781-1810`
- `src/farmbench/engine/crop-completion-harvest.ts:300-320`
- `src/farmbench/engine/harvest.ts:188`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.