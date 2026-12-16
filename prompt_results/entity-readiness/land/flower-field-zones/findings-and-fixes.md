# Findings and fixes — flower field zones

Re-derived from commit `04d291f4c`.

## F-11a (prompt F-11) — High [source-verified] — flower zones use generic GDD and base temperature

- Where: `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` / `#ZONE_GDD_BASE_C` (crop-zones.ts:135-170, fallbacks at :504-505).
- Why: `cut_flowers` and `sunflower_flowers` have no entries, so zones use target 1200 and base 10 °C instead of the catalog cutting contract (four Celsius GDD cycles, flower base temperature). Cut dates and bloom timing are wrong even though zone parity holds.
- Fix: add both flower ids (from the catalog GDD basis) or resolve the values from `CropDefinition` instead of a second table.
- Positive regression: a zoned flower stand reaches the same stage/day as a whole-field stand with identical weather.
- Negative regression: an unknown crop still gets the documented fallback.

## FFZ-01 — High [source-verified] — zoned flower cut bypasses the cooler gate

- Where: `src/farmbench/engine/crop-zones.ts#harvestZone` (no `flowerCoolingGate`) versus `src/farmbench/engine/crop-completion.ts:1436`.
- Why: the whole-field path refuses a cut without a serviceable cooler (`COOLING_REQUIRED`), but the zoned path can harvest and mint bunches without one, so the cooler requirement is outlet-dependent.
- Fix: call `infrastructure-assets.ts#flowerCoolingGate` (and capacity gate) in `harvestZone` before minting the lot.
- Positive regression: a zoned cut with no cooler is refused with `COOLING_REQUIRED`.
- Negative regression: a serviceable cooler leaves the cut unchanged.

## FFZ-03 — High [source-verified] — zones share one weather reading

- Where: `src/farmbench/engine/crop-zones.ts#microclimateForField` (1704-1713) returns one location-based profile per field.
- Why: frost/hail/heat outcomes cannot differ by zone, so heterogeneous-field claims are only about soil/yield potential.
- Fix: derive a per-zone microclimate (zone centroid or explicit zone weather) and use it in `advanceZoneTick` and the heat/hail paths.
- Positive regression: a frost pocket zone is damaged while another zone is not.
- Negative regression: uniform weather still yields identical zone outcomes.

## ZONE-B/ZONE-C (shared)

Zone-history merge lag and the missing field/zone mirror invariant are documented in the field-zones and field-rotation-history audits.

## Verified present

Flower crop ids, per-zone cut counters, bunch-unit lots with cut ordinals (F-07), `flower_cutter` binding (F-08), zoned history and rollup. No fixed-seed economics evidence.
