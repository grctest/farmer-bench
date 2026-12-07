# Stage 5 — Fieldwork and stress effects

Rain-driven trafficability and crop water stress should change real daily decisions.

## What works

- Trafficability is a single authority: `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464-474`) gates field work, and work windows combine it with smoke/lightning (`src/farmbench/engine/work-windows.ts#assessWorkWindow`, [[weather#Work windows]]).
- Crop water stress is priced through ET deficits (`WATER_STRESS_KY`, `etDeficitYieldFactor`, [[crops#Yield and harvest]]), fed by soil water from `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:518-659`).
- Runoff from rain is computed by `runoffForField` and debited from P/K pools (`src/farmbench/engine/agronomy-field-weather.ts:352-375`).

## What is broken or missing for an AI agent

- Trafficability is mostly freeze-driven in the shipped seed profiles ([[weather#Work windows]]: "non-trafficable days are freeze-driven because the wet threshold is rarely reached"), so a rainfall-regime edge produces fewer blocked-field days than the regime would suggest. The wet gate exists but is seldom the binding one.
- The agent can see today's trafficability but cannot see the regime-conditioned `pWetTomorrow` on the forecast rows it would use to plan tomorrow's field work (same root cause as F-1).

## What is live

Water stress and trafficability both consume the real seeded weather and soil-water path rather than a static proxy.
