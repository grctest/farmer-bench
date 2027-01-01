# Harvest

## Question

Drive `harvestZone` per planned zone; does each planted zone settle a harvest?

## Contract

`lat.md/spatial-realism.md#Field zones` says zoned harvest mints one `CommodityLot` per harvested zone (`L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}`), and `harvestZone` gates on maturity, PHI and failure. `lat.md/crops.md#Crop development` describes the zoned harvest-ready rules.

## What works

`probes/probe-04-harvest-settlement.seed1.ts` (seed 1):

- Planting both zones, holding both stands mature, and booking `harvest_field` with `zones: ['Z-01','Z-02']` returns `OK` and creates order `WO-002`.
- The live order completes in 13 phases with `committedZones: ['Z-01','Z-02']` and `zoneProgress: { Z-01: 100, Z-02: 100 }`.
- Two lots are minted, one per zone:
  - `L-F-001-Z-01-corn-Y0` — 687 bu, grade `high moisture`, `valueCents: 296784`;
  - `L-F-001-Z-02-corn-Y0` — 612 bu, grade `high moisture`, `valueCents: 264384`.
- Both zones return to `standStatus: 'fallow'` with the stand cleared; a repeated harvest booking returns `ZONE_NOT_MATURE` and creates no additional lots (still 2).
- The zone harvest commit is wired from the scheduler: `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest branch calls `harvestZone` (line 1487) and `settleZonedHarvest`; it skips zones that are not harvest-ready.

## What was broken and is now fixed

**Finding F-02 (Medium, fixed): an all-ineligible whole-field harvest no longer books an order.**

- `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` now uses `bookedIds = harvestable` and, when `harvestable.length === 0`, returns the first blocked zone code (`ZONE_NOT_MATURE` / `NO_CROP`) with `zoneResults` and `enablingTool: 'get_zone_detail'` without calling `createOperationWorkOrder`.
- `probes/probe-05-empty-eligibility.seed1.out` (seed 1): on a fully fallow two-zone field `harvest_field` returns `ZONE_NOT_MATURE`, `zoneResults` both `ZONE_NOT_MATURE` ("has no standing crop"), `booked: null`.
- Regression test: `tests/unit/runner/zone-tools.test.ts` → `all-fallow whole-field harvest refuses without booking an order`.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probes: `probes/probe-04-harvest-settlement.seed1.ts`, `probes/probe-05-empty-eligibility.seed1.ts` (`.out` alongside).
- Source: `src/farmbench/engine/crop-zones.ts#harvestZone` (line 1310), `#isZoneHarvestReady`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest branch (line 1487); `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` line 606.

