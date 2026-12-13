# Stage 3 — Local nutrient deposit

Question: drive `applyFertilizerToZones` on half the field at a doubled rate; does only the worked zone gain N/P/K and burn locally instead of a whole-field mean?

## What works

- `applyFertilizerToZones` (`src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones`) maps over the zone list and returns every non-targeted zone unchanged (`if (!targets.has(zone.id)) return zone`), so the untouched half's `soil` is preserved.
- For targeted zones it applies `fertilizerZoneApplication(productId, effectiveRate)` through `applyNutrientFlux`, and logs one `ZoneApplicationLogEntry` per target with the effective rate.
- `coverageCappedRate(rate, workedFraction)` caps a 2× half pass at 1× (see stage 2), so the covered half is not double-concentrated.
- The caller passes one zone at a time (`targetZoneIds: [zoneId]`, `crop-zone-commit.ts:1397`), so a multi-zone pass commits per zone in zone order.

## What is broken

- The deposit lands in `field.zoneSoils` only (`writeZonePlots`, `crop-zone-commit.ts:1565-1583`). It does not reach the grid N/P/K rasters, which were seeded once from `field.soil` (`grid-tick.ts:356,481`) and are only debited by uptake (`grid-tick.ts:819-831`). Consequently the per-cell `burnFactorsForSoil` never sees the deposit.
- Because the rate is capped to the full-rate equivalent, a 2× half pass never creates a 2× deposit anywhere; "burn locally" cannot be observed even in principle from this path.
- `applyLimeToZones` silently drops `workedFraction` (`crop-zone-commit.ts:1363`; input type at `spatial-nutrients-spray-health.ts:1116-1126`).

## Assessment

Local deposit into zone soil works; local burn and whole-field-mean avoidance are only nominal. The untouched half is genuinely untouched, which is the one clean part of the guarantee.

Runtime behavior: **not re-probed**.
