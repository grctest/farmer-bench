# 2. Rainfall ponding

**Question:** does prolonged rain actually pond fields and block work orders?

## Design intent

`lat.md/weather.md` (`#Work windows`) says field trafficability combines frozen ground and a ~95% field-capacity wet threshold, and `lat.md/environmental-systems.md` says a flood incident is an optional farm-level record that blocks field work. `lat.md/land-water.md` (`#Drainage`) describes ponding depth feeding trafficability and the pond observation. Work orders are supposed to pause or refuse when a field is not trafficable.

## What the code does

- `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts`) derives local weather, updates soil water with `updateSoilWithFlux`, computes `pondDepthMm` and, when a drainage record exists, persists `drainage.pondDepthMm`.
- `agronomy.ts:1479-1505` sets the field-level `trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...))`, with an optional `trafficOverride`.
- `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:466`) returns `frozen`, `saturated` or `trafficable` from soil temperature, plant-available-water fraction (`TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`) and WFPS (`TRAFFICABILITY_MAX_WFPS = 0.75`).
- The scheduler pauses work orders on `!field.trafficable` (`src/farmbench/engine/scheduler/index.ts:986,1264,1834,1912`) and `machinery-system.ts:1166` refuses to resume repairs on an untrafficable field.
- `workWindowBlock` (`src/farmbench/tools/work-window-gates.ts`) and `assessWorkWindow` (`src/farmbench/engine/work-windows.ts`) report `TRAFFICABILITY` for closed spray/harvest/outdoor windows.

## Runtime probe (seed 1)

- Setting soil water to 0.95 of the available range produced `soilTrafficabilityReason = "saturated"`; at 0.80 it was still `"trafficable"`. So the wet gate is reachable from rain-driven water accumulation.
- After saturating an installed-tile field and ticking one phase, the persisted `drainage.pondDepthMm` was `0.00047` mm (WFPS 1.0); the field remained trafficable.
- Arming a flood event on day 2 made `field.trafficable` false; `manage_work_windows` returned harvest and outdoor `status: "closed"`, `reason: "trafficability"`, `enablingTool: "install_tile"`.
- Under an active flood, a young corn stand (`stage: emergence`) was driven to `stage: failed, deathCause: drown` on the first tick with the event active (`evaluateCropKillGates`, `src/farmbench/engine/crop-kill-gates.ts:219-225`).
- `get_field_status` reported `trafficable: false` while `trafficabilityReason: "trafficable"` during the flood (see stage 1).

## What works

- Prolonged rainfall raises soil water and crosses the available-water threshold, returning `saturated` and pausing work orders.
- An active flood event blocks all field work at the field level and closes the work-window read.
- Young stands drown while a flood event is active, and the death cause is recorded.

## What is broken or missing

- **Persisted pond depth does not gate trafficability.** `isTrafficable(soil)` and `soilTrafficabilityReason(soil)` take only the soil and never read `drainage.pondDepthMm`. A field with computed ponding (1.2 mm in the pure-function probe) can still be `trafficable` if soil moisture is below the 0.85 threshold.
- **The pond-depth drown gate is effectively unreachable.** `DROWN_POND_MM` is 10 mm (`src/farmbench/engine/crop-kill-gates.ts:25`), but `pondDepthMmForField` (`src/farmbench/engine/tile-drainage.ts:357`) scales runoff by `wetSpotPondingDays` (which itself contains `wetSpotFraction`) and a `0.5` factor. With the shipped `wetSpotFraction` of 0.12 (derived at `install_tile`) and the `MAX_DAILY_PRECIP_MM = 150` cap, the peak quarter-day pond depth is only ~2 mm. Drowning therefore happens through WFPS or `floodActive`, never through the pond-depth channel. The `pondDepthMm` calculation is effectively an observation-only number.
- **`trafficabilityReason` misreports flood blocks** (same root as stage 1: `soilTrafficabilityReason(field.soil)` is used even when the block is the active flood event).
- **No ponding-specific alert.** `workWindowAlerts` and the field alerts surface the trafficability code but do not name the pond depth or the flood event; the agent must read `get_drainage_risk` / observation to understand why.

## Fixes

1. Thread persisted pond depth into the trafficability gate: add an optional `pondDepthMm` to a field-level gate (or `trafficabilityReason(soil, { pondDepthMm })`) and block when ponding exceeds a published threshold (e.g. reuse a scaled `DROWN_POND_MM` or a new trafficability pond threshold).
2. Either rescale `pondDepthMmForField` (remove the double `wetSpotFraction`/`0.5` reduction, or compare against a realistic mm band) or lower `DROWN_POND_MM` to the pond depths the formula can actually produce, and pin the range with a unit test.
3. Add a `flood` branch to the field trafficability reason so the observation read does not contradict itself.
4. Add a ponding/flood alert naming `get_drainage_risk` and the active event when `pondDepthMm > 0` or a flood is active.

