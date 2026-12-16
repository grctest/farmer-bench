# Stage 6 — Harvest

Question: driving `harvestZone` per planned zone, does each planted zone settle a harvest?

## What works

- **source-verified** `crop-zones.ts#harvestZone` (:1202) validates the zone, stand and readiness, mints one `ZoneCommodityLot` per zone with an id including field, zone, crop and year (`L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}`), and returns the updated zones plus zone history contributions.
- **source-verified** `crop-zone-commit.ts#settleZonedHarvest` prices exposure losses and appends lots per zone, and the fanout planner enumerates each target once.
- **source-verified** harvest readiness gates are per zone (`ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED`).

## Gaps

- Domain refusals throw `TypeError` (`:1212,1225-1237,1240-1242`) - again a harness-classified error at the tool boundary.
- Whole-field harvest with mixed zones proceeds for OK zones and skips others with only a tool-result notice (stage 3).

## Fix

- Use typed domain errors, and persist the mixed-field notice.
