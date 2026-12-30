# Stage 9 — Rotation memory and repeat seasons

**Verdict for this stage: Partially functional (source-verified).**
Per-zone history and rotation penalties are live. Two gaps: `zone.soil` water is
not advanced per day (FFZ-10), and the exported `appendZonedHistory` /
`mergeZonedHistoryToField` helpers are not the writers used by the live path
(FFZ-08).

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Per-zone history written on every cut | pass | `harvestZone` calls `appendZoneHistory` (crop-zones.ts line 1631) per cut; `mirrorHarvestZoneHistories` records per-zone history in `field.zoneHistories` |
| Rotation penalty applied per zone | pass | `src/farmbench/engine/agronomy.ts` ~line 2322 uses `zone.priorCropHistory` via `refinedRotationQualityFactor` and `rotationPenaltyForFieldZone` (`field-history.ts`) |
| Legume N credit | pass | `crop-zones.ts#legumeNCreditForCrop` (line 1674) backed by `LEGUME_N_CREDIT_LB_AC` (line 178) |
| History bounded to 4 seasons | pass | `appendZoneHistory` slices to 4; `field-history.ts` `zoneHistoryContributionsFromZones` |
| Second-season cut parity | pass (mechanically) | `flowerCutCycleForYear` resets `cutsThisYear` on the year boundary (`phenology.ts` line 385); `assertFlowerCutRolloverReplay` guards replay |
| Zone soil carries into the next season | partial | `field.zoneSoils` copied at zone creation and written on zone harvest nutrient settlement, but not advanced by the daily water flux (FFZ-10) |
| Stand telemetry | partial | `withStandTelemetry` (`crop-zones.ts` line 1949) is called on the field stand in `agronomy.ts`; zone stands are advanced directly through `advanceZoneTick`, so `zones[].cropStand` carries the same telemetry fields but is not written via `withStandTelemetry` |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Rotation memory | via `get_zone_detail`/`get_management_zones` history | yes | `appendZoneHistory` per cut | rotation penalty applied | `zone.priorCropHistory` in zone history | n/a | yes across years |
| Repeat year | year rollover | yes | `flowerCutCycleForYear` | counter resets, plan retained | `flowerCutting` read | yes | yes |

## Trace

- History: `harvestZone` → `appendZoneHistory(zone, cropId, yearIndex, yieldPerAcre)` (4-record cap) and `zoneHistoryContributionsFromZones` → `mirrorHarvestZoneHistories`.
- Rotation: `agronomy.ts` zone quality callback reads `zone.priorCropHistory`.
- Year boundary: `phenology.ts#flowerCutCycleForYear` (line 385) resets `cutsThisYear` and preserves `expectedCutsPerYear`/`windows`; `assertFlowerCutRolloverReplay` catches double reset.
- Evidence class: source-verified.
