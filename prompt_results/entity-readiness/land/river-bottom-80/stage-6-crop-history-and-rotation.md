# Stage 6 — Crop history and rotation memory

## Scope

Verify `withFieldHistory` (4 seasons), `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (0.12 gap · 0.04/yr consecutive capped 0.15, floor 0.7), `rotationDiversityIndex`, `plantingRotationQuality`, `ROTATION_INTERVAL_YEARS` persist across seasons and change the next crop; repeated corn penalised, legume/alfalfa/cover credit real.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Bounded history | `withFieldHistory` keeps most recent 4 seasons, replaces same year | `engine/field-history.ts#withFieldHistory` (24) | source-verified |
| Sequence/since | `cropHistorySequence` (102), `yearsSinceHistoryCrop` (110) | `engine/field-history.ts` | source-verified |
| Rotation penalty | `rotationAcceptance` (153): interval penalty `gap/required * 0.12`, consecutive `min(0.15, n*0.04)`, floor 0.7; strict policy can reject with `ROTATION_REJECTED` | `engine/field-history.ts` | source-verified |
| Interval table | `ROTATION_INTERVAL_YEARS` imported from `crop-quality.ts` | `engine/crop-quality.ts`; `field-history.ts` | source-verified |
| Diversity | `rotationDiversityIndex` (238) + advisory reader | `engine/field-history.ts` | source-verified |
| Planting quality | `plantingRotationQuality` (662) returns rotated factor; folded into `seedQuality` at planting | `tools/registry-work-order-planting.ts` lines 1598/1631 and 2173/2184 | source-verified |
| Legume credit | `legumePredecessorQualityCredit` returns 1.02 for soybean/alfalfa/cover_mix before an eligible successor | `engine/field-history.ts` lines 61–75 | source-verified |
| Persistent write | `withFieldHistoryOncePerCropYear` writes at harvest (`crop-completion-harvest.ts`, `crop-operations.ts`) and `withPlantingHistoryQuality` writes at planting | `engine/crop-completion-harvest.ts:76`; `engine/crop-operations.ts:1549` | source-verified |
| Invariant | field history ≤ 4 rows, sorted, unique `(cropId, yearIndex)` | `state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Zone history | Mirrored to `zoneHistories` through zone commits (see L-04 lag) | `engine/field-zones.ts#withFieldZoneHistories` | source-verified |

## Trace

- **Public tools**: `plant_field` (rotation strict/advisory), `get_field_status` (history/rotation readiness in observation views).
- **Handler → mutation**: harvest completion appends a history row; planting computes `plantingRotationQuality` and multiplies into `seedQuality`.
- **Engine mutation**: `field.fieldHistory`, `field.zoneHistories`.
- **Scheduler/Night**: harvest completion path; no separate Night writer.
- **Persisted state**: history survives the year boundary; year index recorded.
- **Observation**: observation views project rotation readiness; `get_field_status` exposes field history (v6 observation).
- **Ledger/NAV**: indirect via yield; no direct posting.
- **Economic check (source arithmetic)**: second consecutive corn carries `1 - 0.04 = 0.96` factor (plus interval penalty); a 1.02 legume credit offsets against a successor's `seedQuality`. These are source-derived multipliers, not a proven profit.

## Status

**Functional in source.** Bounded four-season memory, penalties and legume credit are live in the planting path. The `withPlantingHistoryQuality` exported writer has no current caller (planting uses `plantingRotationQuality` + `seedQuality` directly), which is a helper drift note only. Runtime not re-probed.
