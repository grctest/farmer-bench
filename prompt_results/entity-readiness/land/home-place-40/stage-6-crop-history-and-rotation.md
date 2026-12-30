# Stage 6 — Crop history and rotation memory

**Verdict: Functional at source level (runtime not re-probed).**
Four-season history, rotation penalty, legume predecessor credit, diversity index and per-zone history persist and reach the next crop's quality; the two planting entry points apply the penalty. `withPlantingHistoryQuality` is unused, but the same helper is called directly in the tool layer.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `withFieldHistory` keeps last 4 seasons, year-authoritative | `src/farmbench/engine/field-history.ts:24-52` | source-verified |
| `withFieldHistoryOncePerCropYear` prevents double rows | `field-history.ts:92-100` | source-verified |
| `cropHistorySequence`, `yearsSinceHistoryCrop` | `field-history.ts:102-118` | source-verified |
| `rotationAcceptance`: interval 0.12·gap, consecutive 0.04/yr capped 0.15, 0.7 floor | `field-history.ts:153-236` | source-verified |
| `rotationDiversityIndex` returns `undefined` for empty history | `field-history.ts:238-257` | source-verified |
| `plantingRotationQuality` combines rotation penalty and legume credit | `field-history.ts:662-685` | source-verified |
| `ROTATION_INTERVAL_YEARS` (corn/soybean/wheat 1 yr, potato/sugar beet/dry bean/alfalfa 3, cover_mix 0) | `src/farmbench/engine/crop-quality.ts:1778-1794` | source-verified |
| Rotation penalty reaches seed quality | `registry-work-order-planting.ts:1598-1603,2173-2183` (`seedQuality: ... × rotationQuality`) | source-verified |
| History written at harvest/cover termination | `crop-completion.ts:1621`; `crop-completion-harvest.ts:468`; `crop-operations.ts:1549` | source-verified |
| Zone histories persist | `field-history.ts:617-650`; `crop-zone-commit.ts:323` (`withFieldZoneHistories`) | source-verified |
| Legume/alfalfa/cover N credit reaches soil | `coverCropNitrogenCredit` (`soil.ts:963-972`), `applyCoverTerminationNitrogen`; crop-quality predecessor quality 1.02 (`field-history.ts:64-80,702-712`) | source-verified |
| History survives year boundary | bounded store in `field.fieldHistory` / `field.zoneHistories`; no year reset | source-verified |
| `withPlantingHistoryQuality` has no caller | declared `field-history.ts:687-700`; only direct `plantingRotationQuality` calls in work-order planting | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `plant_field` (`createPlantingWorkOrder`) reads history; harvest/termination completion writes it |
| Engine | `rotationAcceptance`, `plantingRotationQuality`, `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `zonedRotationPenaltyFactor`, `coverCropNitrogenCredit` |
| Persisted state | `field.fieldHistory`, `field.zoneHistories`, stand `initialQuality` (planting), soil N |
| Invariants | `assertHistoryAndGradedLots` caps 4/season, ordering, uniqueness, non-negative yield (`invariants-extra.ts:2619-2677`) |
| Observation | `get_field_status` publishes `fieldHistory` (last 4), `rotationPathogenPressure`; zone rows expose zone stage/crop |
| Ledger/NAV | No direct posting; history changes yield/quality → crop value and harvest revenue |

## Findings

- No dead rotation path found. Repeated corn on `home_place_40` yields `consecutivePenalty = 0.04` on the second season and up to `0.15`, matching the documented caps; soybean/alfalfa/cover predecessor returns 1.02 quality and a real N credit.
- **HP-13 (Low): `withPlantingHistoryQuality` is dead.** It encodes the same state write the tool layer performs piecewise; keeping an unused alternate writer invites drift. Fix: call it from the planting completion path or delete it. Regression: a plant followed by a harvest produces exactly one history row per crop-year via either path.
