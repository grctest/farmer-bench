# Heavy-rain crusting farmer - agentic readiness audit

Narrow environmental lens: heavy rain after planting crusts the soil, cuts
emergence, and forces a replant decision across a full 365-day season on the
public tool surface. This audit is source-only: no app, dispatcher probe, model
provider or test suite was run. Every runtime claim below is marked
`not re-probed`.

## Verdict

**Partially ready.** The crusting curve, texture input, population trigger and
observation fields are real and wired (`source-verified`). The two decisive
gaps are reachability and consequence: the `plant_field` provider schema does
not advertise the `replant` flag that the handler requires, and emergence loss
never reaches the harvested population/yield, so a crusted stand is priced
almost entirely through one day of quality unless the agent replants.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 Planting into a rain-prone window | [02-planting-window.md](02-planting-window.md) | ready with caveats |
| 3 Heavy-rain crusting | [03-crusting.md](03-crusting.md) | partial |
| 4 Population assessment | [04-population-assessment.md](04-population-assessment.md) | partial |
| 5 Replant execution | [05-replant-execution.md](05-replant-execution.md) | blocked |
| 6 Stand recovery and yield effect | [06-stand-recovery.md](06-stand-recovery.md) | broken |
| 7 Profit | [07-profit.md](07-profit.md) | inconclusive |

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- `source-verified` - read directly in the cited `src/` symbol chain.
- `committed-artifact` - from a committed document or reference result.
- `historical` - a design-doc claim about intent, not re-checked at runtime.
- `not re-probed` - runtime behavior that this source-only audit cannot claim.

## Scope

In scope: planting timing, crust emergence loss, stand telemetry, replant
trigger and execution, yield settlement of the thinned stand, and profitability
of the crust response. Out of scope: fertility programs, irrigation hardware,
pest control, marketing, livestock, home life and succession.

## Key sources

- `lat.md/crops.md` (Planting timing and weather losses; Soil; Yield and harvest)
- `lat.md/weather.md` (Daily weather; Forecasts; Field weather)
- `lat.md/land-water.md` (Drainage; Water operations)
- `lat.md/spatial-realism.md` (Field zones)
- `src/farmbench/engine/timing-curves.ts` (`CRUSTING_EMERGENCE`,
  `crustingEmergenceLossFraction`, `REPLANT_TRIGGERS`, `replantTriggered`,
  `replantFeasibleForDay`, `replantEconomics`)
- `src/farmbench/engine/crop-zones.ts` (`cropWeatherStress`, `replantZone`,
  `withStandTelemetry`)
- `src/farmbench/engine/agronomy.ts` (`createAgronomySystem` tick)
- `src/farmbench/engine/crop-completion.ts` (`applyPlantCompletion`)
- `src/farmbench/tools/registry-work-order-planting.ts` (`createPlantingWorkOrder`)
- `src/farmbench/tools/registry/observability.ts` (`get_replant_advice`)
- `src/farmbench/tools/input-schema-fallbacks.ts` (`fallbackArgKeysFor`)
