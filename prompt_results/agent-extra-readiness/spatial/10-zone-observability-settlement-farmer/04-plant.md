# Plant

## Question

Drive `plantZone` per planned zone; is every intended zone planted exactly once?

## Contract

`lat.md/spatial-realism.md#Field zones` says `plantZone` runs the zone lifecycle and zoned planting derives population from seed units, catalog rate and booked acres. The live route is `plant_field` → `createZonedPlantingWorkOrder` → `createOperationWorkOrder`, with per-zone execution at `ZONE_COMPLETE` through `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`.

## What works

- `probes/probe-03-plant-advance.seed1.ts` (seed 1): `plant_field` with `zones: ['Z-01','Z-02']` returns `OK`, books both zones (20 acres each), and after two live phase ticks the order is `complete`.
- The resulting field has one stand per zone: `Z-01` and `Z-02` each show `cropId: 'corn'`, `standStatus: 'active'`, `gddTarget: 1425`, with zone-specific `yieldPotentialPerAcre` (48.23 vs 37.133).
- `plantZone` maps only the matching `zoneId` (`zones.map(zone => zone.id !== input.zoneId ? zone : { ...planted })`) and `validateZonePlant` refuses an already-active zone with `ZONE_OCCUPIED`; re-entry through `applyZoneDECommit` also returns early when a zone is already active.
- `probes/probe-02` confirms a zoned single-zone plant (`zoneId: 'Z-01'`) returns `OK` and books only `Z-01`.

## What was broken and is now fixed

**Finding F-01 (High, fixed): an all-ineligible whole-field plant no longer books or charges seed.**

- `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` now computes `bookedIds = plantable` and, when `plantable.length === 0`, returns `FIELD_OCCUPIED` (or the first blocked zone code) with `zoneResults` and `enablingTool` **before** `createOperationWorkOrder` and `consumeSeedInventoryForPlantOrder`.
- `probes/probe-05-empty-eligibility.seed1.out` (seed 1): whole-field `plant_field` with both zones already carrying corn returns `FIELD_OCCUPIED`, `zoneResults` both `ZONE_OCCUPIED`, `booked: null`, and the seed lot is untouched (`seedBefore = seedAfter = 2,680,000`); both stands remain `active`.
- Partial booking still occurs when at least one zone is plantable (`probes/probe-02-fanout-mixed-notice.seed1.out`: mixed field books only `Z-02`).
- Regression test: `tests/unit/runner/zone-tools.test.ts` → `all-occupied whole-field plant refuses without booking an order or consuming seed`.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probes: `probes/probe-03-plant-advance.seed1.ts`, `probes/probe-05-empty-eligibility.seed1.ts` (`.out` alongside).
- Source: `src/farmbench/engine/crop-zones.ts#plantZone`, `#validateZonePlant`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (plant branch); `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` line 2036.

