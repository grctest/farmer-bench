# Stage 6 — Harvest

## Question

Does `harvestZone` let each planted zone settle a harvest, and can it be fanned out once per mature zone?

## Intended contract (docs)

`lat.md/crops.md#Yield and harvest` (line 23) says harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`. `lat.md/spatial-realism.md#Field zones` (line 11) names `harvestZone` as the zone lifecycle mutation; `lat.md/crop-operations.md#Harvest logistics` notes per-zone history and grading.

## What works

- `harvestZone(zones, {zoneId, …})` (`crop-zones.ts:788-905`) targets one zone, enforces `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`, mints a per-zone lot with id `L-${fieldId}-${zoneId}-${cropId}`, appends zone history and sets the harvested zone `standStatus:'fallow'`. Neighbouring zones are untouched.
- Probe: after forcing maturity, fan-out over Z-01/Z-02/Z-03 produced three distinct lots (`L-F-001-Z-01-corn` 16 bu/11200¢, `…Z-02…` 13 bu/9100¢, `…Z-03…` 39 bu/27300¢), one per zone; all three zones went `fallow` (probe2-main `stage6_lots`, `stage6_afterHarvest`).
- Exactly-once is enforced at the helper: a second `harvestZone` on Z-01 throws `ZONE_NOT_MATURE: zone Z-01 has no standing crop` (probe2-main `stage6_doubleHarvestError`).
- Production caller chain is live: `scheduler/index.ts:447-478` → `applyZoneDECommit` harvest case (`crop-zone-commit.ts:217-308`) calls `harvestZone` at `crop-zone-commit.ts:238` and appends the lot to `state.inventory` (lines 269–285). The harvest fan-out planner (`planHarvestFanout`) is live via `registry-work-order-harvest.ts:306`.

## What is broken or missing for an AI agent

- **Zonal harvest value is invisible in the observation.** `harvestZone` produces a value-coded lot (`valueCents`) and a grade, but the per-zone `lot`/`harvestLog` lines are not projected into `get_zone_detail` or `get_observation`. `get_zone_detail` after harvest would still report `stage: null` and no lot id (stage 1 gap). The agent sees `ZONE_COMPLETE` coverage alerts, not which zone yielded what.
- **A mixed-field harvest can silently leave a zone standing.** `planHarvestFanout` marks immature/PHI-blocked zones `ok:false`; the whole-field handler books the mature zones and attaches a `MIXED_FIELD_USE_ZONE_TOOL` notice only to the tool result (stage 3). A skipped zone produces no lot and no persistent notice, so from a later observation the skip is indistinguishable from "harvest succeeded everywhere".
- `applyZoneCompletion` by itself emits a `ZONE_COMPLETE` event for a harvest order but mints **no** lot (probe3-settlement, stage 7) — so an agent that watches only that event may believe settlement happened when the D/E commit has not run.

## Fix

1. Project per-zone harvest outcomes (`lotId`, `quantity`, `grade`, `valueCents`) into `get_zone_detail` and `buildObservation` via the zone/harvest-log seam.
2. Persist mixed-field harvest skips as real notices (stage-3 fix) so a skipped immature zone is auditable.
3. Include a `settled: true/false` field on the `ZONE_COMPLETE` event when the D/E commit actually mints a lot, so coverage and settlement are not conflated.

## Evidence citations

`src/farmbench/engine/crop-zones.ts#harvestZone:788-905`; live caller chain `src/farmbench/engine/scheduler/index.ts:447-478` → `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471` (harvestZone at 238, inventory append at 269-285); planner caller `src/farmbench/tools/registry-work-order-harvest.ts#planHarvestFanout:306`; `--seed 1` probe fields `stage6_lots`, `stage6_doubleHarvestError`, `stage6_afterHarvest`, `stage7_applyZoneCompletionHarvest`.
