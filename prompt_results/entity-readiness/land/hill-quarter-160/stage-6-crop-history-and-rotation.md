# Stage 6 — Crop history and rotation memory

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | rotation acceptance is inside `plant_field` (planting path); no standalone tool is needed; `get_field_status` exposes `fieldHistory`/rotation data via observation |
| Reachable | pass | any `hill_quarter_160` planting goes through `plantingRotationQuality`/`rotationAcceptance` |
| Executed | source-verified only | `withFieldHistoryOncePerCropYear` runs at planting/stand creation; `withFieldHistory` runs at harvest |
| Effective | pass | `rotationQuality` feeds `seedQuality` on the planting effect; harvest appends history; legume predecessor adds 1.02 quality credit |
| Observable & recoverable | pass | strict policy returns `ROTATION_REJECTED` with `waitUntilYearIndex` and `alternativeCropId`; advisory mode only reduces quality |
| Settled & durable | pass | `field.fieldHistory` bounded to last 4 seasons; `zoneHistories` merged and validated by `assertHistoryAndGradedLots` |
| Repeatable & economical | pass (source) | history is year-indexed and persists across seasons; repeated corn is penalised |

## Evidence matrix

| Step | Public tool/action | Handler / engine | Night | Persisted state / invariants | Observation | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Bounded field history | planting/harvest | `withFieldHistory`, `withFieldHistoryOncePerCropYear` | crop completion / operations | `field.fieldHistory` (last 4), year-authoritative replace | `get_field_status` exposes history-derived routes | `field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `#cropHistorySequence` | source-verified |
| Rotation acceptance | `plant_field` | `rotationAcceptance` | — | advisory penalty factor; strict rejection data | response `reasons`, `penaltyFactor`, `waitUntilYearIndex`, `alternativeCropId` | `field-history.ts#rotationAcceptance`, `#yearsSinceHistoryCrop` | source-verified |
| Quality credit | `plant_field` | `plantingRotationQuality` → `seedQuality` | planting effect | `cropStand.seedQuality` | result quality | `field-history.ts#plantingRotationQuality`, `#legumePredecessorQualityCredit` (`field-history.ts:73-86`), `registry-work-order-planting.ts:1598,1631` | source-verified |
| Interval table | — | `ROTATION_INTERVAL_YEARS` | — | — | — | `crop-quality.ts:1779-1795` (corn 1, potato/sugar_beet/dry_bean/alfalfa 3, canola/sunflower/pumpkin 2, cover_mix 0) | source-verified |
| Diversity | — | `rotationDiversityIndex` | — | — | advisory read (returns undefined on empty series) | `field-history.ts#rotationDiversityIndex`, `#rotationDiversityAdvisory` | source-verified |
| Zone history merge | — | `withFieldZoneHistories` called by `createFieldZones`; `zonedRotationPenaltyFactor` | — | `zoneHistories` per `fieldId:zoneId`, last 4 seasons | consumed by `plantingRotationQuality` on zoned fields | `field-zones.ts#createFieldZones`, `field-history.ts#zonedRotationPenaltyFactor` | source-verified |

## Arithmetic verified

- Interval penalty: `max(0, (required − yearsSince)/required) × 0.12`.
- Consecutive penalty: `min(0.15, consecutiveYears × 0.04)`.
- Overall factor: `max(0.7, 1 − intervalPenalty − consecutivePenalty)`.
- Corn interval = 1: previous-year corn passes the interval check (yearsSince 1) but adds 0.04 consecutive penalty; two prior consecutive corn seasons add 0.08; the legume predecessor credit is 1.02 (only when the predecessor is soybean/alfalfa/cover_mix and the successor is eligible).
- So repeated corn on `hill_quarter_160` is penalised only via the consecutive-season term (0.04/season), never by the interval term for interval-1 crops. This matches the documented contract.

## Notes

- `withFieldHistory` caps the history at the last 4 entries (`history.slice(-4)`), and `withFieldHistoryOncePerCropYear` prevents multiple records for one crop year (repeat-cut crops).
- A legume/alfalfa/cover predecessor does return a small quality credit (1.02) plus the intercropping/termination nitrogen credit pathway (`intercropping.ts#terminateIntercrop` and `soil.ts#coverCropNitrogenCredit`) — both are source-present.
- The `rotationAcceptance` note in the prompt (0.12, 0.04 capped 0.15, floor 0.7) matches the source.

## Stage verdict

**Fully functional (source-verified)** — crop history, rotation penalties, legume credit, per-zone history persistence and strict policy are live and reach planting quality. No dispatcher execution was performed.

