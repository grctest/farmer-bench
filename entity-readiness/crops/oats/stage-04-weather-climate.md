# Stage 4 — Weather and climate: good and bad

Stage verdict: **Partially functional**. GDD unit handling, Ky drought at boot–anthesis, heat/frost/hail/waterlogging are live; the flowering-date publication is off by roughly a phenological phase, and frost-at-planting is not gated for oats.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| GDD basis 4.4/29/1100 from catalog, no vernalization | source-verified | `crops/oats.json:4-10`; `crop-completion.ts:640-649`; `agronomy.ts:558-560` (`vernalizationIncluded ?? wheat`) | Pass |
| GDD is Celsius; °F days scale ×1.8, never ±32 | source-verified | `core/units.ts:171-181` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`); `catalog/crops.ts:54-84` (`assertCanonicalGddUnits`) | Pass |
| `WATER_STRESS_KY.small_grain.boot_anthesis = 1.3` consumed | source-verified | `yield.ts:190-197,202-245`; `agronomy.ts:1250-1254`; `crop-zones.ts:1192-1205` | Pass |
| Drought sensitivity at boot–anthesis affects quality | source-verified | `agronomy.ts:1238-1249` (`etWaterQualityFactor`); `yield.ts:262-278` (`etDeficitYieldFactor`) | Pass |
| Crusting / replant, waterlogging, drought kill, flowering heat, hail, frost | source-verified | `agronomy.ts:921-937,1098-1221`; `timing-curves.ts:363-390,476-494`; `yield.ts:384-404` | Pass |
| `floweringHeatYieldFactor` `small_grain` anthesis is live | source-verified | `agronomy.ts:1116-1131` passes `heatGroup.stage` ('anthesis') | Pass |
| `predictedFloweringDayFor` publishes a usable flowering date | source-verified | `phenology.ts:13-33,227-230,363-366` divides `gddTarget` (1100 = maturity) by 12 d⁻¹ → day ≈ planting+92; actual flowering at 0.5–0.7 fraction (`stageForGdd`, `:280-294`) | **Fail** (OAT-04) |
| Cool wet harvest mould risk is a real storage driver | source-verified | `drying.ts:565-585` generic `mycotoxinRiskIndex`; `crops/oats.json` high-airflow note only shown by `storage.ts:1491` | **Fail** (OAT-05) |
| Mar 20 planting: soil-temp gate permits early but not frozen seedbed | source-verified | `timing-curves.ts:53-58` (min 4 °C), `registry-work-order-planting.ts:920-944` (`germinationFactor<=0` → `COLD_SEEDBED_ZERO_YIELD`) | Pass |
| Early frost reaches `frostKillFactor` for oats | source-verified | `agronomy.ts:183-192` hardiness −5 °C for oats, `:1151-1165` kill gate; `water-rights.ts:766-772` `FROST_TENDER_CROPS` excludes oats so planting-time frost gate does not apply | Partial (OAT-16) |

## Full trace

1. **Public tool / action + exact schema.** `get_field_status` (`observability.ts:183-215`, generated closed schema), `forecast` data through observation (`observe.ts#buildObservation`), `plant_field` (required alternatives `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`; `tools/registry.ts:262-266`), `manage_water_ops`/`arm_frost_protection` where applicable (`lat.md/land-water.md:71-75`). No tool accepts a caller-supplied GDD or °F-day value; `assertCanonicalGddUnits` rejects ambiguous catalog rows.
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`tools/registry.ts:134`), `observeToolEntries` (`:114`), `waterOpsToolEntries` (`:185`); `availableToolsForState` phase filter (`:498-517`); no duplicate names (`:432-441`).
3. **Handler.** `createPlantingWorkOrder` converts run day → Jan DOY (`registry-work-order-planting.ts:152`) and checks cold seedbed (`:920-944`) and frost gate (`:962-1004`); `observe`/`get_field_status` are read-only.
4. **Engine mutation.** `quarterlyCropGdd` uses plain thermal GDD for oats (`agronomy.ts:542-579`); `advanceFieldCrop` (`crop-completion.ts:1501-1560`) accumulates `gddAccrued`, stage and quality; nightly kill gates write `cropStand.stage='failed'` with `deathCause` (`agronomy.ts:1223-1237`); water-stress telemetry written at `:1255-1288`.
5. **Scheduler / Night caller.** `runTick` canonical order `clock→climate→events→scheduler→agronomy→…` (`tick.ts:26-43`); climate regime applied once in `createAgronomySystem` (`lat.md/weather.md:29`, committed doc); source-verified `growingSeasonShiftDays` multiplies GDD by up to ±1% per shifted day (`phenology.ts:272-277`).
6. **Persisted state + invariants.** `field.gddAccrued`, `cropStand.gddAccrued/stage/qualityHistory/waterStressKyStage/infectionPressure/hailDamagePct/frostDamagePct/floweringHotDays`; `state/invariants.ts` checks clock/quantity integrity; no oats-specific weather invariant.
7. **Observation / alert.** `projectFieldBlocks` publishes `soilTemperatureC`, `rainMmLast24h/48h`, `seasonPrecipMm`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays` (`observe-views.ts:1272-1558`) — mostly source-verified before commitment (OAT-04 makes one of them misleading).
8. **Ledger / NAV settlement.** Weather damage lowers `cumulativeQuality` → `biologicalYieldPerAcre` → lot quantity/value at harvest (`crop-completion.ts:817-872,1152-1184`); insurance/frost protection costs post through `postLedgerEntry` in their own tools; no separate weather ledger row.
9. **Exact source symbols.** `phenology.ts:13` `predictedFloweringDayFor`, `:254` `gddForDay`, `:280` `stageForGdd`; `timing-curves.ts:363` `crustingEmergenceLossFraction`, `:425` `replantTriggered`, `:476` `floweringHeatYieldFactor`; `yield.ts:190` `WATER_STRESS_KY`, `:224` `waterStressStageFor`, `:262` `etDeficitYieldFactor`; `agronomy.ts:542` `quarterlyCropGdd`, `:1115` `hardinessThresholdC`, `:1151` `frostKillGate`; `core/units.ts:171`.
10. **Evidence class.** `source-verified`; climate-catalog probabilities are `committed-artifact` (`lat.md/weather.md:35`); no `runtime-probed`.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Weather/field tools registered once. |
| Reachable | Pass | Frost override and traffic override provide recovery. |
| Executed | Pass | GDD/stress/kill mutate stand. |
| Effective | Partial | Most stresses live; flowering date and storage-mould driver defective (OAT-04/05). |
| Observable + recoverable | Partial | Rich telemetry, one misleading date. |
| Settled + durable | Pass | Persisted across tick source-verified. |
| Repeatable + economical | Pass | Generic weather paths deterministic by seed. |

**Findings:** OAT-04, OAT-05, OAT-16.
