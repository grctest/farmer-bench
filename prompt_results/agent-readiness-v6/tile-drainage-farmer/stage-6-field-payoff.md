# Stage 6 - Field payoff

Verify earlier trafficability and work windows reach real field operations, yield, erosion/sediment loss, and harvest rather than only a status field.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Channel | Live caller | Class |
|---|---|---|
| Trafficability | `src/farmbench/engine/agronomy.ts:1430-1444`: `soilTrafficable = isTrafficable(soil) || (field.drainage !== undefined && tileReopensField(...))`; `trafficable` then gates field work dispatch (`src/farmbench/engine/scheduler/index.ts:1220-1230`) and is published by field status. | source-verified |
| Waterlogging quality | `drainedWaterloggingFactor(wfps, field.drainage, ...)` in the physical-quality product (`agronomy.ts:1765-1785`), feeding cumulative quality and harvest. The undrained path uses `waterloggingStressFactor`. | source-verified |
| Soil water / nitrogen | `tileDrainageMm` reduces the water pool in `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:550-587`), lowering WFPS-driven denitrification and leaching (`agronomy-field-weather.ts:299-317`). | source-verified |
| Ponding | `pondDepthMmForField` persisted into `drainage.pondDepthMm` by agronomy and by the Night automation (`agronomy-field-weather.ts:339-360`; `automation.ts:330-345`) - two writers with different inputs (D-09). | source-verified |
| Erosion/sediment | `waterwaySedimentLossForField` (conveyance into the sediment curve, `tile-drainage.ts:648-671`); `runoffForField` provides slope/cover. | source-verified |
| Harvest | Quality and yield reach harvest settlement through the stand's cumulative quality (`src/farmbench/engine/crop-completion-harvest.ts`). | source-verified |
| Work windows | `src/farmbench/engine/work-windows.ts#assessWorkWindow` reads trafficability/weather; drainage changes the field's trafficable state that feeds it. | source-verified |

## Trace

- Wet day -> tile flux removes surplus -> lower WFPS -> better waterlogging factor and less denitrification -> earlier `tileReopensField` -> work orders dispatch -> crop planted/harvested on time -> higher quality and yield.
- No drainage: identical run except the drain terms are absent (`field.drainage === undefined` keeps the plain stress curve), so the effect is attributable.
