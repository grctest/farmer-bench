# 4. Damage and replant — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_replant_advice `*` | observability:2611 | invoke:2621 uses stand.plantingDay:2632, stand.crustRain48hMm:2650; caller plantingDay/rainMmLast48h ignored+echoed:2633-35 | read-only | agronomy→cropWeatherStress:1545 writes crustLoss, emergedPlants, replantRecommended | stand.crustRain48hMm, crustLossPct, emergedPlantsPerAcre | crustLossPct, replantRecommended, hailReplantRecommended, replantFeasible | none | engine/crop-zones.ts:1567-1595 (crustingEmergenceLossFraction:481, replantTriggered:597) | source-verified | partial |
| plant_field replant:true | field-work:269 | createPlantingWorkOrder:612-651 failedStand gate; effectData.replant:1187 | new stand at completion | scheduler | stand replaced | REPLANT_REQUIRED with replantEconomics if not requested:634-651 | seed cost if bound | registry-work-order-planting.ts:612 | source-verified | pass whole-field |

Crusting: cropWeatherStress computes crustRain48hMm from field rain (1556-1561), new event only pre-emergence (1562-1569), emergedPlants reduced (1578-1585), replantTriggered with janDayOfYearFromRunDay(stand.plantingDay) (1590-1594). Persisted by agronomy tick (createAgronomySystem caller). Failed replant without replant:true is non-destructive REPLANT_REQUIRED/FAIL stand preserved (626-651 returns original state).

Gaps: (1) replantFeasible uses (365−day)*12 GDD/day (observability:2661) while createPlanting replant economics uses *15 (registry-work-order-planting:627) — inconsistent feasibility near deadline. V28-04 Low/Medium. (2) enablingTool:'plant' unresolved (see stage 1). (3) V28-02 status: prompt note says still open (caller-preferred); current source FIXED — handler prefers stand values and echoes ignoredArgs. Residual is description drift only. Zone terminate/replant path exists via createTerminateWorkOrder (lat scheduler) but zoned planting parity gaps in stage 3 apply.
