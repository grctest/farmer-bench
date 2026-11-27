# Soil-texture water physics farmer — agentic readiness audit (v2, original analysis)

**Verdict: Partially ready.** Core gap: the texture-derived infiltration and hydraulic-conductivity curves are dead code — the live soil flux never passes `hours` and uses a flat 50 mm cap with rain divided into four phases, so "rain enters at texture-limited capacity and the excess runs off" is not implemented.

- **Lens:** soil texture sets field capacity, wilting point, infiltration and hydraulic conductivity, changing irrigation need and drought risk.
- **Method:** read current source; read-only bun probes from a temp copy confirmed seed-1 rain/WFPS bounds. No live model provider.
- **Design intent read:** `lat.md/crops.md#Soil` + `#Yield and harvest`, `lat.md/land-water.md#Water rights` + `#Irrigation timing`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus shared docs.

## Stage index
| Stage | File | Status |
|---|---|---|
| 1 Field soil texture orientation | [stage-1-field-soil-texture-orientation.md](stage-1-field-soil-texture-orientation.md) | Works (texture shown; derived properties not) |
| 2 Infiltration of a rain event | [stage-2-infiltration-of-a-rain-event.md](stage-2-infiltration-of-a-rain-event.md) | Broken (dead helper) |
| 3 Water holding and stress onset | [stage-3-water-holding-and-stress-onset.md](stage-3-water-holding-and-stress-onset.md) | Works (FC/WP and stress live) |
| 4 Trafficability and irrigation decisions | [stage-4-trafficability-and-irrigation-decisions.md](stage-4-trafficability-and-irrigation-decisions.md) | Partial (wet gate unreachable) |
| 5 Yield and profit | [stage-5-yield-and-profit.md](stage-5-yield-and-profit.md) | Partial (seed 1 loss, no texture counterfactual) |

## What works now
- `createSoil` seeds texture-specific field capacity/wilting point/saturation/OM (`src/farmbench/engine/soil.ts:189-215`, `:263-269`); `get_field_status` exposes `soil.texture` and N/P/K/pH (`src/farmbench/tools/registry/observability.ts:250-262`).
- `waterStress` uses texture-derived available water and feeds the live crop-quality channel (`src/farmbench/engine/soil.ts:565-572`; `src/farmbench/engine/agronomy.ts:1141`); stage-weighted Ky ET-deficit overlay is applied (`:1138-1149`).
- `soilClassYieldMultiplier` (the texture/class yield ceiling) is applied at settlement via `yieldPotential` (`src/farmbench/engine/crop-completion.ts:485,577`; `src/farmbench/engine/yield.ts:17-24`).

## What is broken / missing
- `infiltrationCapacityMm` and `hydraulicConductivityMmPerHour` have **no callers**; `updateSoilWithFlux` only uses them when `hours` is provided, which no live caller does (`src/farmbench/engine/agronomy-field-weather.ts:203-211`; `src/farmbench/engine/soil.ts:448-456`).
- Rain is divided by four per phase, so even the flat 50 mm infiltration cap never binds on seed 1 (probe: max daily 16.1 mm → ~4 mm/phase); runoff and texture-limited excess are always zero.
- Derived water properties (FC, WP, infiltration capacity, Ksat) are not published by any observation tool — only the texture label is.
- Wet trafficability remains freeze-driven; irrigation advice exists but is not driven by texture-limited infiltration.
- Seed 1 is unprofitable (−470,673¢); no texture/physics counterfactual in the reference artifact.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
