# Stage 6 — Crop history and rotation memory

**Verdict: Functional (source-derived; runtime not re-probed).**
Field history is bounded to the last four seasons, keyed by year (so a double crop replaces that season), written once per crop-year at completion and planted with a rotation quality factor. `rotationAcceptance` implements the 0.12 interval penalty and 0.04/yr consecutive penalty capped at 0.15 with a 0.7 floor, never refusing a planting in advisory mode; `plantingRotationQuality` applies a 1.02 legume-predecessor credit. `withPlantingHistoryQuality` is a dead alternate writer (DP-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `withFieldHistory` keeps last 4 seasons, year-authoritative replacement | `engine/field-history.ts:24-54` | source-verified |
| `withFieldHistoryOncePerCropYear` live at completion and planting completion | `crop-completion.ts:1621`; `crop-operations.ts:1549` | source-verified |
| `cropHistorySequence` / `yearsSinceHistoryCrop` | `field-history.ts:102,110` | source-verified |
| `rotationAcceptance` penalty math: interval 0.12, consecutive 0.04/yr cap 0.15, floor 0.7; strict policy adds `ROTATION_REJECTED` + alternative crop | `field-history.ts:153-230` | source-verified |
| `rotationDiversityIndex` returns 0 for monoculture, undefined for empty | `field-history.ts:238-250` | source-verified |
| `plantingRotationQuality` returns field or zoned factor × legume predecessor credit | `field-history.ts:662-682` | source-verified |
| `plantingRotationQuality` called by both planting paths | `registry-work-order-planting.ts:1598,2173` | source-verified |
| `ROTATION_INTERVAL_YEARS` table | `engine/crop-quality.ts:1778` | source-verified |
| Legume/alfalfa/cover predecessor credit (1.02) | `field-history.ts:66-88` | source-verified |
| `withPlantingHistoryQuality` has zero production callers | `field-history.ts:687` (only definition) | source-verified (DP-05) |
| Zone history merge (`withFieldZoneHistories`, `mergeFieldZoneHistoriesToField`) | `field-history.ts:430-470`; `field-zones.ts:502`; `crop-zone-commit.ts:323` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `plant_field` / `create_planting_work_order`, `harvest_field`, `get_field_status` (rotation advisory via observation) |
| Handler | `registry-work-order-planting.ts` applies `plantingRotationQuality` into `seedQuality` |
| Engine mutation | `withFieldHistoryOncePerCropYear` on harvest/planting completion writes `field.fieldHistory` (and `zoneHistories` for zoned harvests) |
| Night/scheduler caller | scheduler completes harvest/plant; agronomy prices `initialQuality`/`yieldPerAcre` |
| Persisted state | `field.fieldHistory` (≤4 records), `field.zoneHistories` (≤4 per zone) |
| Observation | `get_field_status` rotation/diversity advisories; `observe.ts` rotation readiness |
| Ledger/NAV | history feeds yielded bushels → inventory value / NAV; no direct posting |
| Invariants | bounded history checks (`assertHistoryAndGradedLots`, `state/invariants-extra.ts`) |

## Findings

- **DP-05 (Low)** — `withPlantingHistoryQuality` is an unused alternate writer; route planting through it or delete it.

