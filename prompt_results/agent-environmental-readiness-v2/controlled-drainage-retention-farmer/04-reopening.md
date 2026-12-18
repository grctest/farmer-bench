# Stage 4 — Reopening

**Question:** Does trafficability follow the retained water so field work is genuinely delayed?

**Verdict: MOSTLY WORKS.** Retained water reaches the soil-water pool that drives the wet trafficability gate, work orders are refused with a canonical `TRAFFICABILITY` code, and the reopen credit respects the effective coefficient. Two caveats: the delay is bypassable by a caller flag and GDD is not actually trafficability-gated (F6); the reopen gain still cannot distinguish a growing blocked-outlet throttle (F1).

## Intent from the docs

- `lat.md/crops.md#Soil`: `isTrafficable` gates fieldwork; `soilTrafficabilityReason` explains a blocked field.
- `lat.md/crops.md#Crop development`: "GDD accrues only while the seedbed is trafficable and the thermal gate is open, so a cold or waterlogged field loses growing days".
- `lat.md/weather.md#Work windows`: `assessWorkWindow` combines smoke, lightning and field trafficability; spray, harvest and outdoor verdicts all respect trafficability; `manage_work_windows` is the tool.
- `lat.md/land-water.md#Drainage`: `drainageTrafficabilityGain` "reopens drained fields sooner".

## Source-verified chain

**Wet gate:** `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (lines 466–476) returns `frozen` below 2 °C and `saturated` when available-water fraction or WFPS breach the ~95% threshold; `isTrafficable` delegates to it (lines 684–686). Because `settleFieldWeatherAndSoil` leaves more water in the soil under retention (03-physics.md), the WFPS/water Fraction that feeds this gate follows the retained water.

**Reopen credit:** `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` (lines 369–381) is `min(0.25, 0.25 × effectiveCoefficient / design)`, so a blocked or controlled outlet reduces the gain; `tileReopensField` (lines 388–429) compares saturation excess to `min(effectiveCoefficient, gainCapacity)` and refuses to reopen below 2 °C (line 409). The persisted Night gain from `drainageNightEffects` (`decayed.trafficabilityGain`, lines 750–789) is written by `advanceDrainageNight` (`automation.ts` lines 357–380). The prior finding that the reopen gain ignored retained water is resolved.

**Agronomy tick:** `src/farmbench/engine/agronomy.ts` lines 1457–1472 computes `soilTrafficable = isTrafficable(soil) || (field.drainage && tileReopensField(...))`, then `trafficable = !floodActive && (soilTrafficable || trafficOverride)`. It writes `trafficable` onto the field (line 1562), which `buildObservation` publishes with a source tick stamp (`observe.ts` lines 4439–4440).

**Work-order gate:** `src/farmbench/engine/work-windows.ts#assessWorkWindow` (lines 189–297) emits `TRAFFICABILITY` with `enablingTool: 'install_tile'`; `workWindowGate`/`workWindowGateForOrder` (lines 304–354) return it; `src/farmbench/tools/registry-work-orders.ts` lines 1058–1072 refuses the booking with that code. Harvest tools re-check `field.trafficable` (`registry-work-order-harvest.ts` lines 298, 685).

## Caveats

- **F6:** the work-order gate evaluates `isTrafficable(field.soil) || trafficOverride` (registry-work-orders.ts line 1061), where `trafficOverride` is a caller boolean (line 830). A caller can book on a non-trafficable field; the delay is therefore advisory at the tool boundary rather than a hard physical block. Separately, `cropGdd` at `agronomy.ts` lines 1376–1392 takes weather/temperature/photoperiod but **no trafficability input**, so the `crops.md#Crop development` claim that waterlogged fields lose growing days is not reflected in code.
- **F1:** the blocked-outlet derate is constant, so the *rate* at which the field reopens does not worsen with days blocked — it jumps once to the 0.25 throttle and stays there.

## What works

- Retained water changes the soil pool; the wet trafficability gate consumes that pool.
- The trafficability reopen credit is scaled by the live effective coefficient and persisted once per night.
- Work orders and harvest tools receive canonical, actionable `TRAFFICABILITY` refusals.

## How to fix

Gate `cropGdd` on `field.trafficable` (or remove the doc claim), and restrict `trafficOverride` on field work to an explicit diagnostic/force mode that carries a priced penalty rather than a free boolean bypass. Once F1 lands, let the growing blocked throttle progressively shrink the reopen gain instead of a single step.
