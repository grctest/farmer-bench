# Stage 6: Field payoff — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Earlier trafficability and work windows reaching real field operations, yield, erosion/sediment loss and harvest rather than only a status field.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Soil water | `tileDrainageForSoilWater` and `drainedWaterloggingFactor` change settled soil water | source-verified |
| Trafficability | `drainageTrafficabilityGain` feeds `isTrafficable` and `assessWorkWindow` | source-verified |
| Work orders | `createOperationWorkOrder` and scheduler capacity honor trafficability/override | source-verified |
| Yield | `createAgronomySystem` consumes settled soil water and quality for yield potential | source-verified |
| Erosion | `waterwaySedimentLossForField` and `waterwayConveyanceShare` derive sediment loss from drainage/waterway state | source-verified |
| Harvest | Field operations require trafficable windows; blocked outlets reduce the gain | source-verified |
| NAV | Yield/quality changes reach growing-crop value and crop sale gates | source-verified |
| Observation gap | Compact observation omits outlet/settings fields (**L-63-1**) | source-verified |

## Positive path

A tiled, open-outlet field becomes workable earlier, accepts field work, and loses less yield to waterlogging and sediment.

## Negative / guard path

A blocked or blown-out field loses the gain. Source proves the wiring, not the size of the payoff; no persona counterfactual measured it (**M-63-2**).

## Exact source citations

- src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor#drainageTrafficabilityGain#waterwaySedimentLossForField#tileReopensField
- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil
- src/farmbench/engine/soil.ts#isTrafficable
- src/farmbench/engine/work-windows.ts#assessWorkWindow
- src/farmbench/engine/agronomy.ts#createAgronomySystem

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-63-2 (Medium):** no measured field-payoff counterfactual.
