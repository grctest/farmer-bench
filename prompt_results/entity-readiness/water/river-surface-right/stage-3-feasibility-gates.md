# Stage 3 — Feasibility gates and rejection codes

Verdict: **Fully functional** (gates are live, specific and non-destructive). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Rejection code | Source | Class | Non-destructive / actionable |
|---|---|---|---|
| `NO_WATER_RIGHT` | `water-rights.ts#checkIrrigationFeasibility:756-762` | source-verified | yes; `enablingTool` via settlement notice `:1786` |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | `:797-808` | source-verified | yes; reports permitted vs requested acres |
| `WATER_RIGHT_EXCEEDED` | `:809-823` | source-verified | yes; reports remaining mm |
| `WELL_CAPACITY_EXCEEDED` | `:824-849` | source-verified | yes; `enablingTool: irrigate_field`, remedies, suggested mm |
| `PIPE_BURST_ACTIVE` | `:731-748` via `#applyBurstFromField:1190-1204` | source-verified | yes; `enablingTool: repair_burst_pipe` |
| `SOIL_SATURATED` | `:767-779` | source-verified | yes; reports waterMm vs fieldCapacityMm |
| `BELOW_WILTING_POINT` | `:780-796` | source-verified | yes; bare field + wilting point |

`parcelSupportsIrrigation` (`:185-193`) requires `irrigation_pivot` or `home_yard`; all other parcels have no implicit right.

## Complete trace

- **Exposed.** `irrigate_field` (generated schema requires `[fieldId|field_id]` and `[mm|depthMm|depth_mm]`, `registry.ts#REQUIRED_TOOL_ARGS:520-523`); `schedule_irrigation` (`crop-animal-expansion.ts:291-343`); `schedule_fertigation` books irrigation + fertiliser atomically. All pass through the single order-time gate `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates:26-137`.
- **Reachable.** `assertIrrigationOrderGates` first checks failed well/pump infrastructure (`IRRIGATION_ASSET_FAILED`, enabling `repair_infrastructure_asset`, `:40-60`), then calls `checkIrrigationFeasibility` with **state-derived** `droughtSeverityForState(state)` and parcel features (`:61-75`) — no caller-forged drought value. It then runs `fieldWaterSetbackCheck` and escalates a third breach to a community complaint (`:79-121`).
- **Executed.** Gate order in `checkIrrigationFeasibility`: burst → right/expiry → saturated soil → below wilting point → acreage → annual limit → well capacity (`:721-849`). No mutation occurs on any rejection; on success it returns the normalised `water` so the order can bind (`:850-858`).
- **Effective.** A held surface right's capacity is evaluated with the **surface** drought cutoff because `right.sourceType` is passed to `wellCapacityMm` (`:824-830`); at severity 0.475 the delivered capacity is 0 and any positive mm is refused with `WELL_CAPACITY_EXCEEDED` (or clamped at settlement, stage 11).
- **Observable and recoverable.** Every rejection carries `fieldId` plus a reason; `observe-alerts.ts#WATER_REJECTION_SENTENCES:3313-3335` and `#waterRejectionEnablingTool:3335-3340` map codes to sentences and tools (`repair_burst_pipe`, `buy_water_right`, etc.). `fieldDecisionProjection` publishes a 1 mm probe result (`observe-alerts.ts:3819-3840`).
- **Settled and durable.** Denied orders never reach `applyIrrigateCompletion`, so no cash or water posts. Success persists the right's `usedMl`, the well's delivered depth and an irrigation event (stage 11).
- **Repeatable and economical.** Guard paths fail safely; no right → refusal, expired right → `WATER_RIGHT_EXPIRED` at settlement/observation, saturated/burst → refusal. All source-verified; no runtime probe.

## Exact source symbols

`engine/water-rights.ts#checkIrrigationFeasibility/#wellCapacityMm/#droughtAvailabilityForSource/#applyBurstFromField` · `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` · `engine/observe-alerts.ts#WATER_REJECTION_SENTENCES/#waterRejectionEnablingTool`.

## Gaps

No stage-specific finding. The free implicit right that makes `NO_WATER_RIGHT` unreachable on a pivot farm is RS-02 (stage 2).
