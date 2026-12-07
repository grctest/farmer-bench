# Verification — hive siting

## What was verified

- `assessHiveSiting` computes distinct stock/water/sprayer penalties and
  proximity scaling (`apiary-quality.ts:750-812`).
- The daily apiary system reads `seam.siteKind`, applies health/herd penalties,
  scales nectar and forage by `(1 - sitingHazard)`, and persists
  `sitingHazardFactor`/`driftExposureFactor` (`bees.ts:1100-1134`,
  `1213-1234`, `1260-1289`, `1433-1434`).
- Drift deposition is geometry- and wind-dependent (`weather.ts:1586-1615`).
- Water-point hazard is represented (`SITING_WATER_HAZARD`) and water setback
  authority exists (`community.ts:702-735`).
- Reposition stamps `siteKind` into the seam (`registry-livestock-bees-actions.ts:1254`).
- Place does not (`registry-livestock-bees-actions.ts:216-223`).

## What was NOT verified

- No runtime dispatcher probe: the tool was not executed against a live engine.
  Path-success claims are code-read only.
- No full 365-day simulation re-run; profit conclusions rest on source
  accumulation, not meter readings.
- Honey price/NAV magnitude per site not measured.

## Queries used

- `grep assessHiveSiting|driftExposureForPlacement|nearestSensitiveNeighbour|hiveMoveStress|SITING_*` over `src/farmbench`
- `grep createApiarySystem` and `grep driftDepositionFactor` (`*.ts`)
- `grep manage_bees` and `grep siteKind` (`*.ts`)
- `grep waterSetbackGate|WATER_SETBACK_MIN_DISTANCE_M|MAX_FIELD_SETBACK_M|fieldSetbackDistancesFromFeatures`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings H1, H2, M1, L1 |
| committed-artifact | 0 |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No model provider, no dispatcher probe, no lat CLI.
