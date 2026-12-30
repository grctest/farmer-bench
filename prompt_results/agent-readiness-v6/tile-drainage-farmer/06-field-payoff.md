# 06 Field payoff

## Scope

Verify earlier trafficability and work windows reach real field operations, yield,
erosion/sediment loss, and harvest rather than only a status field.

## Evidence matrix

| Payoff channel | Exact source | Live result | Class |
|---|---|---|---|
| Trafficability flag | `agronomy.ts#createAgronomySystem`: `soilTrafficable = isTrafficable(soil) || tileReopensField(...)`; `trafficable = !flood && (soilTrafficable || trafficOverride)`; persisted `field.trafficable` | tile changes the flag (**source-verified**) | source-verified |
| Work windows | `work-windows.ts#assessWorkWindow` takes a `trafficable` argument and returns `code: 'TRAFFICABILITY'` with `enablingTool: 'install_tile'`; `work-window-gates.ts#workWindowBlock` passes `field.trafficable` | spray/harvest gates honor tile reopening (**source-verified**) | source-verified |
| Scheduler operations | `scheduler/index.ts` pauses field orders when `!field.trafficable` (and when `infrastructureBlocksField`), using `trafficOverrideFor(order)` | activation honors tile reopening (**source-verified**) | source-verified |
| Harvest gate | `harvest-gates.ts` and `registry-work-order-harvest.ts` check `if (!field.trafficable && !trafficOverride)` → `FIELD_NOT_TRAFFICABLE` | harvest honors tile reopening (**source-verified**) | source-verified |
| Yield / waterlogging | `agronomy.ts` `physicalQualityRaw` multiplies `drainedWaterloggingFactor(wfps, field.drainage, WATERLOGGING_ONSET_WFPS, WATERLOGGING_FULL_WFPS)` when drainage exists, else `waterloggingStressFactor` | drained WFPS reduces stress → higher physical quality (**source-verified**) | source-verified |
| Water/nutrient effects | `tileDrainageForSoilWater` lowers `soil.waterMm`; `updateSoilWithFlux` computes denitrification/leaching from the pre-drain WFPS and `drainageMm` | less ponding, lower denitrification/leaching (**source-verified**) | source-verified |
| Erosion / sediment | `agronomy.ts` `nightlySoilLossKgHa = erosionRateKgHa/365 + waterwaySedimentKgHa` for tiled managed fields; sediment from `waterwaySedimentLossForField` fed by `waterwayCondition`/`waterwayFraction`; `applyErosionSoilDebit` reduces pools | real soil/nutrient loss from degraded waterways (**source-verified**) | source-verified |
| Harvest | `registry-work-order-harvest.ts` uses `field.trafficable`; `crop-completion` consumes drained/persisted soil and quality inputs | tile state flows into harvest timing/yield (**source-verified**) | source-verified |
| **Booking gates** | `registry-work-orders.ts#createOperationWorkOrder` (`workWindowGateForOrder(..., isTrafficable(field.soil) || trafficOverride, ...)`) and `registry-work-order-planting.ts#plant_field` (`soilTrafficBlock = soilTrafficabilityReason(field.soil); (!field.trafficable || soilTrafficBlock !== 'trafficable')`) | **raw soil re-read blocks tile-reopened fields** (TD-02) (**source-verified**) | source-verified |
| Weather/window alert | `assessWorkWindow` always `enablingTool: 'install_tile'` for a trafficability block, even if tile is already installed | misleading follow-up (folded into TD-02) (**source-verified**) | source-verified |

## Trace

Tile → `tileDrainageForSoilWater` → `updateSoilWithFlux` (lower `waterMm`) →
`drainedWaterloggingFactor` (yield stress) and `tileReopensField` (`field.trafficable`) →
scheduler pause/resume + `harvest-gates` + `work-window-gates` (spray) → harvest/quality.
Sediment: `waterwaySedimentLossForField` → `nightlySoilLossKgHa` → `applyErosionSoilDebit`.
(**source-verified**)

## The blocking gap (TD-02)

A field whose raw soil is still in the band where `tileReopensField` returns true (water up to
0.95 of available water capacity, within one design-day of drainage) has `field.trafficable ===
true` while `soilTrafficabilityReason(field.soil)` is still `'saturated'` (threshold 0.85).
At that moment:

- `plant_field` returns `FIELD_NOT_TRAFFICABLE` (`soilTrafficBlock === 'saturated'`).
- `start_work_order` for planting / outdoor / spray / harvest via `createOperationWorkOrder`
  gets `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` because it passes `isTrafficable(field.soil)`.
- The scheduler and direct harvest do accept the field.

So the advertised "drained fields reopen sooner" edge is only half-reachable: the agent can
harvest or resume an order but cannot book the early planting the persona is built around.
(**source-verified**)

## Observation mismatch

`get_field_status` returns `trafficable: true` with `trafficabilityReason: 'saturated'` on the
same field because one reads `field.trafficable` and the other re-derives
`soilTrafficabilityReason(field.soil)`. This is the same split cause as TD-02.
(**source-verified**)

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: yield/erosion/harvest channels are live; early booking gate is blocked (TD-02).

