# Stage 3 — Rain-driven erosion and nutrient runoff

**Does rainfall actually remove soil and P/K with real state mutation?**

## Intended design

[[lat.md/crops#Crops and soil#Soil]] states that `[[src/farmbench/engine/soil.ts#erosionLossKgHaPerYear]]` and `[[src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa]]` "price losses", and [[lat.md/land-water#Land, leases, and water#Drainage]] says `[[src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa]]` "prices failure and erosion". [[lat.md/weather#Weather and climate#Daily weather]] supplies seeded daily precipitation. The expectation is that rain on a sloping, uncovered field removes topsoil and dissolved P/K as a real environmental externality.

## What works (the calls are real, not dead)

- Both soil helpers are genuinely imported and called in the running season: `phosphorusPotassiumRunoffKgHa` at `src/farmbench/engine/agronomy.ts:705-711` and `erosionLossKgHaPerYear` at `:831-836`. This is a stronger state of wiring than the sibling crusting tree.
- **Runoff really debits P/K pools when it fires.** `agronomy.ts:713-720` feeds the runoff result into `applyNutrientFlux(soilAfterWeather, { applied:{}, cropUptake:{}, losses: runoff })`, and `applyNutrientFlux` (`soil.ts:521-562`) subtracts `losses.phosphorusKgHa`/`potassiumKgHa` from the soil. The debited soil flows through `amendedSoil` → `cropNutrients.soil` → `updated.soil` (`agronomy.ts:755-774,858`). This is genuine state mutation, not a notice.
- **Erosion rate is computed from rain, slope and cover.** `erosionLossKgHaPerYear` (`soil.ts:871-885`) uses `slopeFactor = 0.2 + slope*0.12`, `rainFactor = rain/800`, and `protection = max(0.05, 1 - 0.7*cover - 0.25*residue)`, scaled by the tillage `erosionMultiplier` (`agronomy.ts:836`). Bench-representative inputs (soilClass C → slope 6, rain ≈ 980, cover 0.6) give ≈1,300 kg/ha/yr; no-till cuts that ~4×.
- The tributary water physics are real: `updateSoilWithFlux` (`soil.ts:345-430`) computes infiltration/runoff/drainage, and controlled drainage retention feeds it (`agronomy.ts:698-701`; [[lat.md/land-water#Land, leases, and water#Water operations]]).

## What is broken or missing

- **F-01: P/K runoff is unreachable at any state this persona can create.** `phosphorusPotassiumRunoffKgHa` (`soil.ts:991-1020`) computes `phosphorusLoss = min(P*0.05, max(0, P−120)*0.01*transport)` and `potassiumLoss = min(K*0.05, max(0, K−500)*0.01*transport)`. Default `INITIAL_NUTRIENTS` (`soil.ts:163-173`) are P 10–20 and K 90–150 kg/ha — **both below the thresholds**, so both losses are exactly 0. Crop uptake and erosion (stage 5) only lower P/K further; the persona never applies P/K fertilizer, so the pools can never cross 120/500. Even if they did, `transport = min(1, precipMm/40) * (0.3+slope*0.1) * max(0.1,1−cover)` receives per-tick `precipMm = localWeather.precipMm / 4` (`agronomy.ts:708`), and the live rain generator tops out near 12 mm/day (≈17 mm in a wet regime, with field elevation scaling up to 1.5×), capping `transport` around 0.1. The wiring is live but **uncalibrated into inertness**.
- **F-03: waterway sediment routing is dead code.** `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:444-463`) has no production caller; the only references outside its own file are `tests/unit/engine/agronomy-environment-depth.test.ts:60,372-379,660`. The `install_tile` tool (`src/farmbench/tools/registry/field-work.ts:872`) accepts `waterwayFraction`/`waterwayCondition`, validates them (`:934-947`) and stores them in `field.drainage` through `installTile` (`:988-1009`), but no simulation system reads those fields for sediment loss. Installing a grassed waterway therefore changes no erosion or water-quality outcome.
- **Bare fields bypass the whole seam.** `managedField = cropStand !== undefined || residueKgHa !== undefined` (`agronomy.ts:562-563`); when false, runoff is forced to `{0,0}` (`:712`) and erosion falls back to the unchanged `field.erosionLossKgHa` (`:837`). Opening fields have no `residueKgHa`.
- **No temporal accumulation.** Erosion is written as an instantaneous annual-rate estimate each tick (`agronomy.ts:870`); no kg of topsoil is removed from `soil.organicMatterPct`, `phosphorusKgHa`, or `potassiumKgHa` by erosion. The "soil loss" is a number, not a flux. [[lat.md/crops#Crops and soil#Soil]]
- No agent-visible notice, alert, or tool reports runoff/erosion after a heavy rain (see stage 1).

## Verification notes

Sources opened: `src/farmbench/engine/soil.ts:163-173,345-430,521-562,871-885,991-1020`, `src/farmbench/engine/agronomy.ts:562-563,691-720,830-870`, `src/farmbench/engine/tile-drainage.ts:444-463`, `src/farmbench/tools/registry/field-work.ts:872,934-1009`, `tests/unit/engine/agronomy-environment-depth.test.ts:60,372-379,660`. Caller traces used repo-wide search across `src/` and `tests/`. No runtime probe (EIO).

## Fix pointer

F-01 (lower/calibrate runoff thresholds and use a real per-event transport), F-03 (wire `waterwaySedimentLossKgHa` into the tick), F-05 (gate), F-02/F-08 (make erosion a real soil debit) in [findings-and-fixes.md](findings-and-fixes.md).
