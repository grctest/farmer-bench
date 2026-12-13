# Stage 5 — Consequence

**Result: Partially functional.** The changed water state reaches a yield factor and the trafficability/work-window gate, with the CD-M1 retention inconsistency limiting the controlled-mode leg.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Soil water | tile drainage and retention flow into `updateSoilWithFlux` each quarter-day | `src/farmbench/engine/agronomy-field-weather.ts:306-327`; `src/farmbench/engine/soil.ts:540` | source-verified |
| Yield factor | `drainedWaterloggingFactor` is called by the agronomy quality path | `src/farmbench/engine/agronomy.ts:139`, `:1774`; `src/farmbench/engine/tile-drainage.ts:288-...` | source-verified |
| Quality → yield | the daily quality product feeds harvest biological yield | `lat.md/crops.md#Yield and harvest` (`yieldPotentialPerAcre × cumulativeQuality`) | source-verified |
| Trafficability | field soil water feeds `isTrafficable`, which `assessWorkWindow` and the scheduler gates read | `src/farmbench/engine/soil.ts#isTrafficable`; `src/farmbench/engine/work-windows.ts#assessWorkWindow` (per `lat.md/weather.md#Work windows`) | source-verified |
| Pond/trafficability gain | `pondDepthMmForField` and `drainageTrafficabilityGain` use the effective coefficient | `src/farmbench/engine/tile-drainage.ts:270-286`, `:368-...` | source-verified |
| NAV | changed yield/lots reach NAV through crop valuation and harvest; the outlet itself carries no asset value | `src/farmbench/engine/scoring.ts#computeNav`; `lat.md/scoring.md` | source-verified |
| Leaching/denitrification | retained water changes the soil N water balance through the same `updateSoilWithFlux` path | `src/farmbench/engine/soil.ts:520-560` | source-verified |

## Trace

Outlet set/block → `field.drainage` → agronomy quarter-day: `controlledDrainageRetention` threshold + `effectiveDrainageCoefficientMmPerDay` capacity → `updateSoilWithFlux` (soil water, N losses) → `waterFilledPoreSpace` → `drainedWaterloggingFactor` → daily quality → harvest yield; and soil water → `isTrafficable` → work-window verdicts → scheduler gating. Blocking an outlet therefore makes a field wetter (lower coefficient), which raises waterlogging stress and can close work windows; controlled mode trades drainage for retention.

## Assessment

The consequence chain exists on both legs (yield and trafficability), so this is not a status-flag-only entity. The controlled-mode magnitude is split between two retention vintages (CD-M1), and no fixed-seed controlled-vs-free yield/work-window/leaching comparison was executed, so the economic direction and size are **not verifiable**.
