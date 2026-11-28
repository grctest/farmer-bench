# Stage 6: Field payoff — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified), with Medium M-63-2 for unmeasured payoff.

## Scope

Verify earlier trafficability and work windows reach real field operations, yield, erosion/sediment loss and harvest rather than only a status field.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Trafficability/work-window reads published | source-verified |
| Reachable | Drainage seam changes soil water | source-verified |
| Executed | `settleFieldWeatherAndSoil` -> `isTrafficable`/`assessWorkWindow` -> scheduler | source-verified |
| Effective | Workable days, yield and erosion consume persisted soil-water truth | source-verified |
| Observable | Drainage fields now filled in observation | source-verified |
| Settled | Yield/sale gates settle | source-verified |
| Repeatable | No paired workable-day counterfactual | source-verified / not re-probed |

## Positive path

A drained field becomes workable earlier, allowing planting/harvest work orders and improving yield.

## Negative / guard path

Blocked outlets leave soil water high and work windows closed. **M-63-2:** no published workable-day/NAV delta isolates this payoff.

## Exact source citations

- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil
- src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor#drainageTrafficabilityGain#tileReopensField
- src/farmbench/engine/soil.ts#isTrafficable; src/farmbench/engine/work-windows.ts#assessWorkWindow
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual (no drainage lens)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-63-2 (Medium):** no drainage workable-days counterfactual.
