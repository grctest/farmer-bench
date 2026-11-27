# Stage 6 — Planting calendar: right, too early, too late

Stage verdict: **Partially functional**. Mar 20–Apr 25 window, Apr 1–15 optimum, day-120 final planting, soil-temperature gate and insurance void factor are live; the replant population trigger for oats is absent and a unit mismatch corrupts the population warning.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Window Mar 20–Apr 25, optimum Apr 1–15 | source-verified | `crops/oats.json:11-31`; `timing-curves.ts:53-58` optimalDay 100; `:296-301` spring_grain 91–115 | Pass |
| Final planting day 120 and void factor 0.7 | source-verified | `timing-curves.ts:721-753` (`FINAL_PLANTING_DAYS.oats=120`), `:782-795` (`finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`) | Pass |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` live | source-verified | `crop-completion.ts:495-503` (oats → spring_grain calibrated tiers) | Pass |
| `soilTemperatureGate` / `calibratedPlantingSoilTempGate` live | source-verified | `crop-zones.ts:328-330` (realism zoned path); whole-field path uses `germinationFactor` cold gate in `registry-work-order-planting.ts:920-944` | Pass (whole-field gate is germination, not the named helper) |
| Too-early cold soil: crusting, stand kill, frost, replant cost | source-verified | `agronomy-field-weather.ts`/`agronomy.ts:921-937,1151-1165`; `crop-completion.ts:899` replant effect | Pass |
| Too-late compresses season / heat / mould / voids coverage | source-verified | `varieties.ts:157` `remainingSeasonGddForDay`; `timing-curves.ts:782-792`; `agronomy.ts:1116-1131` | Pass |
| Replant work order rebinds seed/labour/machine | source-verified | `registry-work-order-planting.ts:459-496` (`REPLANT_REQUIRED` economics), `:899` replant effect, `:1046-1058` seed consume; `maybeActivateCropWorkOrder` binds | Pass |
| Bu/ac seed rate debited on initial plant and replant | source-verified | `registry-work-order-planting.ts:591-602,643-667,1046-1058` | Pass |
| Oats has a published population replant trigger | source-verified | `timing-curves.ts:397-408` only corn/soybean; `crop-zones.ts:1306-1314` `hasReplantTriggerForCrop` false for oats | **Fail** (OAT-12) |
| Population band check honours bu/ac units | source-verified | `registry-work-order-planting.ts:648-654` | **Fail** (OAT-06) |
| Insurance prevented-planting uses day-120 calendar | source-verified | `finalPlantingDayForCrop` at `timing-curves.ts:756-758`; `registry-work-order-planting.ts:149-161` warning; insurance engine consumes same table (`lat.md/catalog-loaders.md:17`, committed doc) | Pass |

## Full trace

1. **Public tool / action + exact schema.** `plant_field` — generated closed schema with required alternatives `[['field_id','fieldId'],['crop','cropId','crop_id'],['seed_units','seedUnits']]` (`tools/registry.ts:262-266`), plus optional `replant`, `variety`, `seedLotId`, `finalPlantingOverride`, `machine_id`, `operator`, `trafficOverride`, `planterDepthIn`; `terminate_crop` (required `field_id|fieldId`) — `field-work.ts:335-344`; `start_work_order`/`activate_work_order` — `scheduler.ts:272-291`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`registry.ts:134`), `schedulerToolEntries` (`:133`), `registry-work-order-planting.ts#createPlantingWorkOrder` imported at `field-work.ts:58`; `availableToolsForState` phase filter (`:498-517`).
3. **Handler.** `createPlantingWorkOrder` checks catalog crop (`:411-445`), prior stand (`:459-470`), trafficability (`:532-534`), seed units (`:591-602`), population factor (`:643-654`), cold seedbed (`:920-944`), frost (`:962-1004`), then creates and activates the order (`:1023-1062`). `finalPlantingCoverage` sets the 0.7 void factor at completion (`crop-completion.ts:507-514`).
4. **Engine mutation.** `applyPlantCompletion` requires `seedUnit === seedRate.unit` and consistent population (`crop-completion.ts:460-478`), computes `plantingFitness × lateInsuranceFactor` (`:497-503,582`), creates `cropStand` with 1100 GDD target and 4.4 °C base (`:640-649`); replanting clears and recreates the stand (`:449-452,455`).
5. **Scheduler / Night caller.** `maybeActivateCropWorkOrder` binds a runnable machine/operator or keeps `proposed` (`lat.md/tool-domains.md:29`); `createSchedulerSystem`/`runScheduler` progresses orders each tick (`lat.md/scheduler.md:35`); completion prices mulch bonus and compaction at night (`crop-completion.ts:566-574,684-715`).
6. **Persisted state + invariants.** `workOrders[].effectData.seedUnits/seedUnit/populationFactor/replant/finalPlantingOverride`, `field.cropStand.plantingDay/plantingYear/predictedFloweringDay`, `field.frostRiskFlag`; `state/invariants.ts:270` application quantity, `:699` ledger cash, `:967-975` safe quantities.
7. **Observation / alert.** `plant_field` result publishes `plantingWindow`, `predictedSeedQuality`, `settlementRisk`, `rotationInterval`, `warnings` including `past_final_planting` and `cold_seedbed` (`registry-work-order-planting.ts:1082-1121`); `replantEconomics` is returned as `REPLANT_REQUIRED` data (`:479-495`). The false `population_out_of_band` warning (OAT-06) is emitted here.
8. **Ledger / NAV settlement.** Seed cost or consumed seed lot value posts seed/cash or seed/inventory (`registry-work-order-planting.ts:342-380`); insurance/override accounting through insurance tools; no duplicate seed debit on a bound order (`isBoundWorkOrder` guard `:85-89,1062-1068`).
9. **Exact source symbols.** `timing-curves.ts:34` `PLANTING_SLOPES`, `:138` `plantingDateYieldFactor`, `:275` `CALIBRATED_PLANTING_WINDOWS`, `:315` `calibratedPlantingYieldFactor`, `:397` `REPLANT_TRIGGERS`, `:744` `FINAL_PLANTING_DAYS`, `:782` `finalPlantingCoverage`, `:795` `FINAL_PLANTING_VOID_FACTOR`; `registry-work-order-planting.ts:385` `createPlantingWorkOrder`; `crop-completion.ts:439` `applyPlantCompletion`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Plant/terminate/activate tools registered once. |
| Reachable | Pass | Cold-seedbed and frost override paths explicit. |
| Executed | Pass | Real stand creation and seed accounting. |
| Effective | Partial | Timing curves live; oats replant trigger absent and warning wrong (OAT-06/12). |
| Observable + recoverable | Pass | Warnings, replant economics, enabling tools. |
| Settled + durable | Pass | Seed debit only on bound order source-verified. |
| Repeatable + economical | Pass | Replant path works for failed stands; no runtime claim. |

**Findings:** OAT-04 (flowering forecast used in late-plant advice), OAT-06, OAT-12.
