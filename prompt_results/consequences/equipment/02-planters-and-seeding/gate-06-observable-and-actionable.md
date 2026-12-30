# Gate 6 — Observable and actionable

Requirement: planting deadlines, stand counts, calibration/service/breakdown alerts and field status disclose cause, severity, ids, deadline and enabling tool before loss.

## Trace tuple

| Alert / readout | Discloses | `enablingTool` | Caller / evidence |
|---|---|---|---|
| `PLANTER_UNCALIBRATED` | machine id, days since calibration, fuel/wear uplift line in message | **missing** (no `enablingTool` set in `applyCalibrationConsequences`) | `machinery-system.ts#applyCalibrationConsequences` — source-verified |
| `TYRES_UNCALIBRATED` | tyre calibration lapse | missing | `applyCalibrationConsequences` — source-verified |
| `SERVICE_DUE` | `{machineId} is due for its 100 h / 500 km service… use schedule_maintenance` | message names tool (notice object lacks `enablingTool` field) | `runScheduledMaintenance` — source-verified |
| `plantingWindowDeadlines` | per-field crop window, lateTiers, `enablingTool: 'plant_field'`, replant `get_replant_advice` | yes | `tools/work-order-planning.ts#plantingWindowDeadlines` — source-verified |
| `outside_catalog_window` warning | warning string on `plant_field` response | response includes warnings | `registry-work-order-planting.ts` — source-verified |
| `cold_seedbed` / `COLD_SEEDBED_ZERO_YIELD` | soil temperature, gate, `enablingTool: 'plant_field'` | yes | `registry-work-order-planting.ts#plantingSeedbedAssessment` — source-verified |
| `FROST_RISK` | forecast min C, effective min, failedStandRisk, `requiresOverride` | refusal with data | `registry-work-order-planting.ts` — source-verified |
| Breakdown (`outOfService`, `readyTick`) | machine status via `get_machinery_status`; `shopAlerts` replacement cover | yes (`manage_shop` etc.) | `machinery-system.ts`; `shop.ts#shopAlerts` — source-verified |
| `MACHINE_SPILL` / `MACHINE_SPILL_VIOLATION` | litres, kind, contained, spread field/implement, worker exposure, response deadline; `enablingTool: 'get_machinery_status'` | yes | `machinery-system.ts#settleMachineSpills` — source-verified |
| `MACHINE_FIRE` | observation code on fire-damaged machine, `readyTick` | `machineFireObservation`; cleanup notice names `repair_machine` | `machinery.ts#machineFireObservation`; `emergency-response.ts#settleMachineFireCleanup` — source-verified |
| Stand count / poor emergence | `get_crop_guide` `replantTriggered`; `REPLANT_REQUIRED` response with replant cost assumptions | replant advice tool `get_replant_advice`; `plant_field(replant:true)` | `observability.ts`; `registry-work-order-planting.ts` — source-verified |
| Fouling | `IMPLEMENT_FOULED` data with `foulingPct`, fuel/wear uplift, `enablingTool: 'clean_implement'` (only reachable after baseline) | yes | `machinery-logistics.ts#implementCleaningGate` — source-verified |

## Gaps

- `PLANTER_UNCALIBRATED` carries the diagnostic text but **no `enablingTool`**; the agent must infer `calibrate_equipment`. This is inconsistent with `COMBINE_UNCALIBRATED`, which sets `enablingTool: 'calibrate_equipment'` (finding F4).
- There is no contamination observation because the contamination state is never produced.
- `SERVICE_DUE` mention of `schedule_maintenance` lives in `message`, not a structured `enablingTool` field (low severity; still actionable).

## Gate result

**Partially functional.** Cause, severity, ids, deadlines and enabling tools are disclosed for windows, frost, cold soil, breakdown, spills, fire, service and stand counts; planter calibration and tyre notices omit the structured enabling tool.
