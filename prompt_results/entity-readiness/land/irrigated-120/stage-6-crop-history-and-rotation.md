# Stage 6 — Crop history and rotation memory

## Scope

Verify `withFieldHistory` (last 4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`,
`rotationAcceptance` (0.12·gap interval, 0.04/yr consecutive capped 0.15, floor 0.7),
`rotationDiversityIndex`, `plantingRotationQuality` and `ROTATION_INTERVAL_YEARS` persist across
seasons and change the next crop. Repeated corn on `irrigated_120` must be penalised and a
legume/alfalfa/cover crop must return a real nitrogen/quality credit.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed / read | pass | `plant_field` (rotation advisory/strict), `get_field_status` returns `fieldHistory` (last 4, `observability.ts` 1159) and rotation readiness | source-verified |
| Bounded 4-season memory | pass | `withFieldHistory` (24) replaces the same `yearIndex` row and keeps `slice(-4)`; `withFieldHistoryOncePerCropYear` (92) is idempotent per crop-year | source-verified |
| Sequence / years-since | pass | `cropHistorySequence` (102), `yearsSinceHistoryCrop` (110) | source-verified |
| Rotation penalty math | pass | `rotationAcceptance` (153): interval penalty `(required − since)/required × 0.12`, consecutive `min(0.15, consecutiveYears × 0.04)`, `penaltyFactor = max(0.7, 1 − penalties)`; never refuses unless `policy: 'strict'` (then `ROTATION_REJECTED` with `waitUntilYearIndex`/`alternativeCropId`) | source-verified |
| Interval table | pass | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (1778); imported by `field-history.ts` (4) and `registry-work-order-planting.ts` (25) | source-verified |
| Diversity index | pass | `rotationDiversityIndex` (238); `undefined` for empty history, 0 monoculture, 1 all-distinct; `rotationDiversityAdvisory` (259) | source-verified |
| Reaches the next crop | pass | `plantingRotationQuality` (662) multiplies the acceptance penalty (plus legume credit) and both planting entry points fold it into `seedQuality`: `registry-work-order-planting.ts` lines 1598/1631 and 2173/2184 | source-verified |
| Repeated corn penalised | pass | consecutive corn → `consecutivePenalty` 0.04..0.15 and `continuousCornYieldFactor` ceiling (`yield.ts#consecutiveCornSeasons`/`#continuousCornFactorForHistory`, applied in `harvestedYield` rotation context) | source-verified |
| Legume/alfalfa/cover credit | pass | `legumePredecessorQualityCredit` (61–75) returns 1.02 when the last recorded crop is `soybean`/`alfalfa`/`cover_mix` and the successor is quality-credit-eligible | source-verified |
| Persisted across seasons | pass | harvest completion (`crop-completion-harvest.ts` 468) and planting (`crop-completion.ts` 1621, `crop-operations.ts` 1549) write `fieldHistory`; `assertHistoryAndGradedLots` bounds it | source-verified |
| Zone history | pass / caveat | `withFieldZoneHistories` (617) seeds `zoneHistories`; `zoneHistoryContributionsFromZones` called by `createFieldZones` (502); mirror lag remains open as **L-04** | source-verified |
| Unused writer | **low** | `withPlantingHistoryQuality` (687) has no production caller (tests only) — **IR-07** | source-verified |

## Trace

- **Public tools**: `plant_field`, `get_field_status`, `define_management_zones`, `get_zone_detail`.
- **Handler → engine**: planting reads `plantingRotationQuality`; harvest completion writes
  `withFieldHistory` / `withFieldHistoryOncePerCropYear`.
- **Engine mutation**: `field.fieldHistory` (bounded 4 rows), `field.zoneHistories`; initial stand
  `seedQuality` multiplied by the rotation factor.
- **Scheduler / Night**: harvest completion and crop completion (no dedicated Night writer).
- **Persisted state**: `FieldHistoryEntry[]` on the field, `zoneHistories` map; invariants validate
  ordering and length.
- **Observation**: `get_field_status` returns `fieldHistory`; `rotationDiversityAdvisory` exposes
  diversity; field status rotation readiness.
- **Ledger / NAV**: indirect through yield quality; no direct posting.
- **Exact symbols**: `engine/field-history.ts#withFieldHistory`, `#cropHistorySequence`,
  `#yearsSinceHistoryCrop`, `#rotationAcceptance`, `#rotationDiversityIndex`,
  `#plantingRotationQuality`, `#withFieldZoneHistories`, `#rotationPenaltyForZonedStore`,
  `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`.

## Status

**Functional in source.** Four-season memory, the documented penalty thresholds, the 0.7 floor, a
2% legume credit and the continuous-corn ceiling all reach the next planting. `withPlantingHistoryQuality`
is an unreferenced alternate writer (IR-07, Low) and the zone-history mirror can lag (L-04). Runtime
not re-probed.
