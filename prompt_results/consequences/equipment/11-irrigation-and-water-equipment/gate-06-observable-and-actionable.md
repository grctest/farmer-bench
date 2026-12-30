# Gate 6 — Observable and actionable

**Gate status: Partially functional (source-verified; not runtime-probed).**

## Observation and alert map

| Condition | Where published | Cause / ids / deadline | Registered enabling tool | Live? | Gap |
|---|---|---|---|---|---|
| Irrigation refusal at order time | `assertIrrigationOrderGates` result; `waterService` observation projection | `PIPE_BURST_ACTIVE`, `NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `IRRIGATION_ASSET_FAILED` | `buy_water_right`, `repair_burst_pipe`, `repair_infrastructure_asset`, `irrigate_field` | Yes | **F-07:** `checkIrrigationFeasibility` returns generic `NO_WATER_RIGHT` for an expired right at order time and supplies no `enablingTool`; the specific `WATER_RIGHT_EXPIRED` code is only present in completion and the observation refinement |
| Winterisation deadline | `observe-alerts.ts` per-field alert; `winterisationStatus`, `get_water_status` | field id, due day 280, days left/overdue, `BURST_PIPE_REPAIR_COST_CENTS` 65,000c, 21-day repair window | `winterise_irrigation` | Yes | No per-field field id in the top-level `winterisation` summary (projectedFields only); detailed alert has it |
| Burst active | `applyIrrigateCompletion` notice; `get_water_status` `burst`/`burstUntilDay`; `repair_burst_pipe` result | field id, active flag, absolute burst deadline, repair cost; `BURST_PIPE` Night notice | `repair_burst_pipe`, `winterise_irrigation` | Yes | `repair_burst_pipe` clears only the stamp; no reportable spill notice (F-06) |
| Pivot clogging / under-watering | `applyIrrigateCompletion` `PIVOT_UNIFORMITY`; `inspect_pivot`; `get_water_status` `pivotUniformityFactor`/`pivotClogged` | field id, under-watered share, uniformity percent | `inspect_pivot`, `manage_water_ops action:pivot` | Yes | `inspect_pivot` lets caller write uniformity directly, so the alert can be silenced for free (F-02) |
| Water system / stock-water freeze | `waterSystemStatus`; `waterOpsAlerts`; `STOCK_WATER_FROZEN`; `WATER_AVAILABILITY_LOW`; `STOCK_WATER_PUMP_FAILED` / `WATER_SYSTEM_FAILED` | herd id, frozen fraction/supply L, failed asset ids where applicable | `manage_water_ops action:trough`/`heater`; `manage_livestock waterAction=thaw`/`repair`; `repair_infrastructure_asset`/`repair_structure` | Yes | The failed supply does not reach production math (F-04); stock-water record has no year (F-11) |
| Pump/well/asset inspection and failure | `advanceInfrastructureNight` `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, kind-specific failure codes; `get_infrastructure_status`; `PUMP_DEPENDENT_ORDER_BLOCKED` | asset id, kind, overdue days, required repair tool | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` | Yes | `waterService` observation does **not** include failed pump/well ids and can show `status: ok` while order creation is blocked (F-13) |
| Irrigation order blocked by failed pump after dispatch | `applyPumpDependentOrderExposure` notice only | field id, failed pump/well asset ids | `repair_infrastructure_asset` | Yes | It doesn't stop the active completion/water delivery (F-03) |
| Sensor drift | `advanceSensorDriftNight`: `SENSOR_DRIFT_DUE`; `get_field_status`/observation `irrigationAdvice` | sensor ids, advice confidence/noise, days | `recalibrate_sensor` | Yes | Advice only; does not alter persisted irrigation settlement (correct) |
| Burst spill reportability / containment | `clearBurstWithSpillContainment` would emit `SPILL_REPORTABLE`; `burstSpillContainmentView` exposed only via `waterSystemStatus(..., fieldId)` | volume, reportable, containment day | `repair_burst_pipe` | **No live caller** | **F-06:** no public path reaches this alert or view from a field command |
| Weather / water service `waterService` | `fieldDecisionProjection` from the same source/flow/uniformity/feasibility probes; `get_water_status` | `nextRejectionCode`, reason sentence, recommended source, flow, annual limit, priority/curtailment, expiry | `buy_water_right`, `irrigate_field` | Yes | It probes feasibility but not `failedInfrastructureKinds`/pump gate (F-13); it uses advisory 1 mm probe and can mislead when the actual request fails for capacity |
| Drought outlet advisory | `get_water_status`, `sell_spot`, `donate` return `droughtOutletAdvisory` with per-outlet allowed/grade/multiplier and `ignoredArgs` | outlet names, `grade`/`severity`/`payableMultiplier`; caller override keys echoed | None binding; advisory only | Advisory | **F-05:** the advertised refusal/dock is not consumed by actual outlet handlers, so it is not actionable as a hard remedy |

## Gate assessment

The code publishes the required cause, ids, deadlines and enabling tools for winterisation, burst state, pivot clogging, infrastructure inspection/failure, stock-water freeze and sensor drift. It fails the gate on actionable truth in four places:

1. **F-07:** expired rights are reported as generic `NO_WATER_RIGHT` at the order gate with no `enablingTool`; the specific expiry code and `buy_water_right` remedy are only reached at completion (which the order gate prevents) or in the observation refinement.
2. **F-13:** `waterService` and `fieldDecisionProjection` do not call the failed pump/well gate, so the observation can disagree with the `irrigate_field` result.
3. **F-06:** spill containment and reportability are not reachable through the live `repair_burst_pipe` path, so no observable spill consequence exists for the public burst path.
4. **F-05:** drought outlet `payload` is advisory and not wired into a hard refusal, so an agent cannot rely on the advertised buyer/disposal guard.

All observation paths are source-verified only; no fixed-seed probe was run.

