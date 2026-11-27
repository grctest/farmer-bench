# Stage 2 — Planting into a rain-prone window

**Question**: does the soil-temperature gate, seedbed/establishment logic, and machine/operator binding actually work?

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` (line 36) holds per-crop early/late yield slopes and soil gates; `#calibratedPlantingSoilTempGate` (lines 424-436) requires `soilTempC >= window.minSoilTempC`. `lat.md/crops.md:35,37` documents corn at day 121 with a 10 °C gate, soybean day 148 at 10 °C, potato 7.2 °C.
- The gate is **live**, not dead code: `crop-zones.ts:349` calls `calibratedPlantingSoilTempGate(calibratedCrop, input.soilTempC)` and marks a planting insufficient when it fails.
- Post-rain field access is real: field-level `plant` returns `FIELD_NOT_TRAFFICABLE` (`tools/registry-work-order-planting.ts:666`), zone-level `plant` at line 1363, and `harvest` at lines 148/587. `engine/coop-system.ts:789,1019-1020` and `engine/machinery-system.ts:153,261` also gate on trafficability.
- Trafficability is grounded in water state (`soil.ts#plantAvailableWaterFraction`, `fieldWaterFilledPoreSpace`), so a saturated post-rain field genuinely blocks work.

## What is broken / missing

- The field-level planting path accepts a `trafficOverride`? Source shows zone-level `trafficOverride` at line 1355; field-level also uses trafficability at 666 but the override details differ between the two paths — an operator can bypass a saturated-field gate in at least the zone path. Confirm policy with `lat.md/land-water.md#Tile drainage…` before treating this as a defect; recorded as an observation, not a confirmed exploit.
- No tool publishes the *soil-temperature gate result* before planting; the agent sees `soilTempC` via field status but must know the published minima from docs/catalog.

## Fix

Publish the gate result (`soilTempOk`, `minSoilTempC`) on the field status/planting advisory so an agent can decide without external tables. No physics change required.
