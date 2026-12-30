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

## What is broken or missing

**Finding F-01 (High): an all-ineligible whole-field plant still books and charges seed.**

- In `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (line 2036):

  `const bookedIds = plantable.length > 0 ? plantable : scope.zoneIds;`

  so when every zone is skipped (for example both zones already carry a crop), the fallback re-books all scope zones instead of refusing.
- `probes/probe-05-empty-eligibility.seed1.ts` shows the live `plant_field` result:
  - code `OK`;
  - `zoneResults` both `ZONE_OCCUPIED`;
  - a booked `active` order with `zones: [Z-01, Z-02]`;
  - the probe seed lot drops from `2,680,000` to `1,340,000` seeds at booking;
  - after the order completes, both zones still carry the original corn stands and the seed remains deducted (no refund).
- This violates the intended per-zone semantics ("skipped zones are skipped"): the agent is charged seed for a booking that cannot plant anything.

## Recommended fix

- In `createZonedPlantingWorkOrder`, treat `plantable.length === 0` on a whole-field request as a refusal (or at minimum a non-booking notice): return a code such as `FIELD_OCCUPIED` / `NO_ELIGIBLE_ZONES` with `zoneResults` and the `MIXED_FIELD_USE_ZONE_TOOL` notice, and do not call `createOperationWorkOrder` or `consumeSeedInventoryForPlantOrder`.
- Keep the mixed-field booking when at least one zone is plantable; only the empty-eligible case should refuse.
- Add a regression test using `probes/probe-05` as the fixture (occupied-zones whole-field plant must not decrement seed inventory).

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probes: `probes/probe-03-plant-advance.seed1.ts`, `probes/probe-05-empty-eligibility.seed1.ts` (`.out` alongside).
- Source: `src/farmbench/engine/crop-zones.ts#plantZone`, `#validateZonePlant`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (plant branch); `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` line 2036.

