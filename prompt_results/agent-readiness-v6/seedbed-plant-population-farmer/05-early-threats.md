# Stage 5 — Early threats (source-verified)

**Verdict: Partial.** Frost/crust/replant authorities are live and the read-only advice path is honest; on the zoned opening the stand telemetry that would drive the advice is never written, and the replant recovery loop has no observable trigger.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_replant_advice` (`observability.ts#2731-2813`, order 1.95, `observe`, phase `'*'`, read-only, `fieldId`/`field_id`, optional `crop`; caller `plantingDay`/`rainMmLast48h` echoed in `ignoredArgs`); `get_field_status` (same); `plant_field` with `replant: true`; `terminate_crop` via work orders | source-verified |
| Registration / availability | all registered once; no prereq; `get_replant_advice` is read-only and dry-run excluded; `plant_field` phase `'*'` | source-verified |
| Handler | `getReplantAdvice.invoke` computes `trigger = replantTriggered(cropId, plants, janDayOfYearFromRunDay(plantingDay))` only for the eight `REPLANT_TRIGGERS` crops; `crustLoss = crustingEmergenceLossFraction(stand?.crustRain48hMm ?? 0, field.soil.texture)`; `feasible = replantFeasibleForDay(clock.day, stand.gddTarget)`; returns `targetSource` and `enablingTool: plant_field` | source-verified |
| Engine mutation (live effects) | `crop-kill-gates.ts#evaluateCropKillGates` calls `frostKillFactor` (55); `agronomy.ts#cropWeatherStress` caller at 1612 computes crust loss, emerged population and `replantRecommended`, stamped by `withStandTelemetry` (2081); `crop-zones.ts#replantZone` (1043–1082) clears and replants; `crop-zone-commit.ts#replantZone` branch (870–921) | source-verified |
| Engine mutation (read-only advice) | `crustingStandFactor` is a deprecated alias with no caller (`timing-curves.ts#236-248`); `replantEconomics`, `remainingSeasonGddForDay` are advisory/booking inputs; `get_replant_advice` writes no state | source-verified |
| Scheduler / Night caller | `agronomy.ts#createAgronomySystem` per tick; zoned stand deaths set `standStatus: 'failed'` in `crop-zone-commit.ts` 974–995; `terminate_crop` fans out per zone with a mixed-field notice (`registry-work-orders.ts#createZonedTerminateWorkOrder` 245+) | source-verified |
| Persisted state / invariants | stand fields `crustLossPct`, `crustRain48hMm`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`, `stage: failed`; `terminationAllowedForStand` permits failed stands and standless zones (`registry-work-orders.ts#221-228`) | source-verified |
| Observation / alert | `fieldDecisionProjection` emits `crop:replant`, `crop:crust`, `crop:population_gap` alerts with `enablingTool: get_replant_advice` (`observe-alerts.ts#1294-1326`) — all from `field.cropStand` | source-verified |
| Ledger / NAV | failed stand valued at zero (`crop-valuation.ts#growingCropValueCents` 43); replant charges seed once through the same planting path; no automatic free replant | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Frost kill is live through the shared verdict | `crop-kill-gates.ts#evaluateCropKillGates` 55 → `timing-curves.ts#frostKillFactor` 251–266 | source-verified | Pass |
| Crusting loss uses actual soil texture (SP-03 resolved) | `crop-zones.ts#cropWeatherStress` 1870–1872 `crustingEmergenceLossFraction(crustRain48hMm, field.soil.texture)`; `observability.ts#2769-2772`; deprecated alias has no caller | source-verified | Pass |
| Replant trigger uses a minimum surviving population and remaining GDD | `timing-curves.ts#replantTriggered` 559–575; `replantFeasibleForDay` in advice; `replantAssumptionsFor` in booking (`registry-work-order-planting.ts#634-656`) | source-verified | Pass for whole-field |
| Advice is read-only and echoes caller values | `observability.ts#2753-2756, 2805-2807` | source-verified | Pass |
| `plant_field replant:true` works only after a true failed stand | whole-field `failedStand && !replantRequested → REPLANT_REQUIRED` (855–885); zoned `replant` flag at 2142 | source-verified | Pass (whole-field) |
| `terminate_crop` recovery works for failed/standless zones | `terminationAllowedForStand`; zoned terminate fan-out | source-verified | Pass |
| Zoned stands receive crust/emergence/replant telemetry | `withStandTelemetry` patches only `field.cropStand` (crop-zones.ts 1803–1814); `crop-zone-commit.ts` has no telemetry writes; `getReplantAdvice` reads only `field.cropStand` | source-verified | **Fail — F-SP-05** |
| Default target makes the thin-stand alert fire | `observe-alerts.ts#1315-1317` requires persisted `stand.targetPlantsPerAcre`; zoned planting never sets it | source-verified | **Fail — F-SP-02** |

**Findings:** F-SP-05 (High), F-SP-02 (Medium), F-SP-04 (Critical, terms/telemetry). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed.
