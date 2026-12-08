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

## Enhancement pass

Static re-verification against current source; no dispatcher probe, run, model
provider or lat CLI was invoked (runtime not re-probed).

- H1: `registry-livestock-bees-actions.ts:216-223` still upserts the seam only
  with a briefing seam / plan target, while `:1250-1255, 1331` (reposition)
  stamps `siteKind`, and `bees.ts:1100-1109` reads `seam.siteKind`.
- H2: `apiary-quality.ts:667-684` is still per-day only; `quotesToolEntries`
  (`quotes.ts:1180-1200`) has no projection tool and no `project_*siting*`
  symbol exists in `src/farmbench`.
- M1: `quotes.ts:1150-1171` still defaults to 5 km and returns the nearest
  field; `nearestSensitiveNeighbour` is `community.ts:899-917`.
- L1: the only writes of `sitingHazardFactor`/`driftExposureFactor` are
  `bees.ts:1433-1434`; place/reposition do not clear them.
- NEW-01: three producers of drift exposure - `apiary-quality.ts:787`,
  `bees.ts:1434`, `foundation.ts:838-841` (`observe-views.ts:2726-2736`).

Read queries used (grep scoped to `src/farmbench`, `*.ts` where the tree has
long lines): `sitingHazardFactor|driftExposureFactor`, `upsertApiarySeam`,
`seam.siteKind|siteKind:`, `nearestTargetDistanceKm`, `project_hive|hiveSiting|
siting_projection`, `max_colonies` (checked via the apiary catalog: 30, so the
40-seam cap in `registry-apiary-upkeep.ts:106,112` is not reachable).

Evidence classes: all findings source-verified; no committed-artifact,
runtime-probed or historical claims. Honey price/NAV magnitude per site and the
365-day profit comparison remain unverified without a run.
