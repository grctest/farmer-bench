# Stage 3 — Feasibility gates

**Verdict: Fully functional** · Evidence class: **source-verified**.

`parcelSupportsIrrigation` and `checkIrrigationFeasibility` are live and return the seven named codes. Every irrigation-booking surface shares `assertIrrigationOrderGates`, so there is no alternate path. All rejections are non-destructive and carry an actionable next tool/remedy.

## Evidence matrix

| Gate / code | Source symbol | Evidence |
|---|---|---|
| Parcel capability (`irrigation_pivot`/`home_yard`) | `water-rights.ts#parcelSupportsIrrigation:185-193` | source-verified |
| `NO_WATER_RIGHT` | `checkIrrigationFeasibility:756-762` | source-verified |
| `PIPE_BURST_ACTIVE` | `checkIrrigationFeasibility:733-748` → `applyBurstFromField:1190` | source-verified |
| `SOIL_SATURATED` | `checkIrrigationFeasibility:768-779` | source-verified |
| `BELOW_WILTING_POINT` | `checkIrrigationFeasibility:780-796` | source-verified |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | `checkIrrigationFeasibility:797-808` | source-verified |
| `WATER_RIGHT_EXCEEDED` | `checkIrrigationFeasibility:809-823` | source-verified |
| `WELL_CAPACITY_EXCEEDED` (+ remedies) | `checkIrrigationFeasibility:824-849` | source-verified |
| Expiry code `WATER_RIGHT_EXPIRED` | `ensureFieldWater:279-284` (undefined) → `applyIrrigateCompletion:1769-1795`; `observe-alerts.ts:3833-3840` refines the advisory code | source-verified |
| Shared order-time gate | `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |

## Complete trace

- **Public tool/action + schema**: `irrigate_field` (`field-work.ts`, required `field_id|fieldId` + `mm|depthMm|depth_mm`), `schedule_irrigation` (`crop-animal-expansion.ts:294`), `schedule_fertigation` (`crop-animal-expansion.ts:349`); all wrap creation with `assertIrrigationOrderGates`.
- **Registration/availability**: field-work domain, phase `M/A/E`, one entry each.
- **Handler**: `assertIrrigationOrderGates` checks failed well/pump assets, then calls `checkIrrigationFeasibility` with the field, requested mm/acres, clock, `droughtSeverityForState(state)`, and catalog parcel features; on failure it returns `{state, code, data}` unchanged.
- **Engine mutation**: on success it stores `feasibility.water` (the normalized right/well resolution) and records setback warnings/complaint; no cash/soil mutation at order time.
- **Scheduler/Night caller**: `applyIrrigateCompletion` re-checks the burst gate and resolves water again at completion; expired rights fail the order with `WATER_RIGHT_EXPIRED` and `enablingTool: buy_water_right`.
- **Persisted state/invariants**: no state write on rejection; `assertWater` validates the normalized seam.
- **Observation/alert**: `observe-alerts.ts#WATER_REJECTION_SENTENCES:3313-3330` and `waterRejectionEnablingTool:3333-3345` map every code to prose + enabling tool; `fieldDecisionProjection` probes a 1 mm pass.
- **Ledger/NAV settlement**: denied irrigation posts no cash (`applyIrrigateCompletion` returns before any ledger entry).
- **Exact source symbol**: `water-rights.ts#checkIrrigationFeasibility`, `#applyBurstFromField`; `field-work-irrigation-gates.ts#assertIrrigationOrderGates`.

## Finding

No open finding. Note the nuance: `checkIrrigationFeasibility` maps an expired right to `NO_WATER_RIGHT` (via `ensureFieldWater` returning `undefined`), while settlement and the observation projection refine it to `WATER_RIGHT_EXPIRED`; the enabling tool is `buy_water_right` on both paths.
