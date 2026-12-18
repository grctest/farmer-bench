# Stage 1 - Soil class orientation

## What works (source-verified)

- The opening field is the 40-acre home place, class `B` from
  `src/farmbench/catalog/data/parcels.json` (starting lease). It is zoned into
  two strips, and every opening zone inherits the field class
  (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`, lines
  322-374, called at 731-738). Default spatial mode is zoned
  (`src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`, zonesEnabled true).
- `get_soil_report` publishes `soilClass`, `soilClassYieldMultiplier` and
  `soilClassCeilingProvenance` per field
  (`src/farmbench/tools/registry/observe.ts#get_soil_report`, lines 1088-1092).
  This closes the previous "class-ceiling provenance" gap.
- The field observation block publishes `soilClass` and `soilClassMultiplier`
  (`src/farmbench/engine/observe-views.ts#projectFieldBlocks`, lines
  3460-3462), plus `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`,
  `stoneAfterPick` and `stoneBruiseRiskAfterPickPct` (3464-3479).
- `rank_varieties` applies the class multiplier when a `fieldId` is supplied
  (`src/farmbench/tools/registry/observe.ts`, lines 1644-1680).
- Land purchases carry the parcel class and a class-derived texture
  (`src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass`, lines
  38-60), so buying better ground is a real, visible lever.
- `SOIL_CLASS_YIELD_MULT` is catalog-backed from
  `catalog/data/realism/grading.json` with a provisional fallback
  (A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72, unknown 1)
  (`src/farmbench/engine/soil-grading.ts`, lines 17-88).

## Gaps for an agent

- **Zone orientation is thin (Medium; M4 in findings).**
  `get_zone_detail` (`src/farmbench/tools/registry/observability.ts`, lines
  1221-1360) returns `yieldPotentialPct` from the zone row but no
  `zone.soilClass`, no `zone.cropStand.yieldPotentialPerAcre` or
  `cumulativeQuality`, and no zone soil pH/compaction/stone. Its `stage` reads
  `field.cropStand?.stage`, which is null for zoned stands - the stage
  actually lives on `zone.cropStand`. An agent on the default farm cannot see
  which zone is class-capped or what a zone's settled potential is.
- **`get_field_status` shows the class but not the multiplier.**
  `soilClass` at `src/farmbench/tools/registry/observability.ts` line 600;
  no `soilClassMultiplier` field, unlike the observation block. Low within M4.
- **Classless zones bypass the ceiling (Medium; M1 in findings).**
  `plantZone` falls back to `input.soilClass`
  (`src/farmbench/engine/crop-zones.ts`, lines 518-519), but neither call site
  passes it (`src/farmbench/engine/crop-zone-commit.ts`, 868-921 and 922-973).
  Opening zones carry the class, but a plan-defined zone layout created by
  `define_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts`,
  2673-2694, optional `soilClass`) replaces them with classless zones, and
  `buildFieldZonesFromPlan` copies only a plan-specified class
  (`src/farmbench/engine/field-zones.ts`, lines 382-391).
- **The class table's published provenance reads `untracked` (Medium; M5).**
  `soilClassYieldTableProvenance` asks
  `evidenceStatusFor('soil_class_yield_mult_A')`
  (`src/farmbench/engine/soil-grading.ts`, lines 69-79), but no
  `soil_class_yield_mult_*` row exists in
  `src/farmbench/catalog/source-register.ts` or the provisional register, so
  the function returns `untracked` even though the catalog says
  `estimate / low confidence`. Unit tests assert `provisional`
  (`tests/unit/runner/soil-nutrient-dispatcher.test.ts` line 100,
  `tests/unit/engine/soil-planting-rewards.test.ts` line 837), so code and
  test disagree by static reading.
- The *ceiling* framing ("no amount of lime or N lifts this") is still only
  implicit in the numeric multiplier; no readout separates inherent from
  remediable loss (Low, unchanged from the previous audit).

## Verdict

**Exposed and functional at field level; incomplete at zone level.** Class is
published and priced, but the default unit of work - the zone - has no class,
potential or explain readout, and the class table's provenance is unregistered.
