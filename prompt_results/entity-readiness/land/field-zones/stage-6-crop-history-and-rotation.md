# Stage 6 — Crop history and rotation memory

## Verdict

**Partially functional.** Field and per-zone history exist, are bounded to four seasons and are
enforced by invariants; rotation acceptance genuinely reduces the next crop's quality factor. The
per-zone store is duplicated (`zone.priorCropHistory` and `field.zoneHistories`) and the two
diverge when a zone layout is re-committed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Four-season field history | `field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear` | source-verified | writes from harvest completion (`crop-completion-harvest.ts:468`) and field ops (`crop-operations.ts:1549`) |
| History sequence / gap | `field-history.ts#cropHistorySequence`, `#yearsSinceHistoryCrop` | source-verified | used by `rotationAcceptance` |
| Acceptance penalties | `field-history.ts#rotationAcceptance` | source-verified | 0.12 per short gap, 0.04 per consecutive season capped 0.15, 0.7 floor; called in `crop-zones.ts:1660` and `registry-work-order-planting.ts:1569` |
| Diversity | `field-history.ts#rotationDiversityIndex`, `#rotationDiversityAdvisory` | source-verified | advisory only; `undefined` for empty series |
| Planting quality hook | `field-history.ts#plantingRotationQuality` | source-verified | called by `registry-work-order-planting.ts:1598` (field) and `:2173` (zone) |
| Rotation intervals | `field-history.ts#ROTATION_INTERVAL_YEARS` | source-verified | drives `rotationAcceptance` |
| Per-zone history | `crop-zones.ts#appendZoneHistory`, `#rotationPenaltyForZone` | source-verified | appended at zone harvest (`crop-zones.ts:1554`), read by agronomy (`agronomy.ts:2295`) |
| Mirrored zone history | `field-history.ts#withFieldZoneHistories` | source-verified | called by `crop-zone-commit.ts:323` and `field-zones.ts:502`; writes `field.zoneHistories` + merged `fieldHistory` |
| Zone-history invariants | `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | ≤4 seasons, non-decreasing year, unique `cropId:yearIndex`, non-negative yield |
| Zoned-store helper | `field-history.ts#rotationPenaltyForZonedStore` | source-verified | **0 production callers** (unwired) |
| Legume N credit | `crop-zones.ts#legumeNCreditForCrop`, `crop-zone-commit.ts:865` | source-verified | credits a prior legume/alfalfa zone at planting and settlement |

## End-to-end trace

- **Public tools / actions / schemas** — `plant_field` / `plant_zones` (zone planting), plus
  `terminate_crop`. History is written by harvest completion, not by a dedicated tool.
- **Registration and availability predicate** — planting entries in
  `registry-work-order-planting.ts#createZonedPlantingWorkOrder` (called from the field-work tool
  hub at `:861`); interactive phase and no domain prerequisite.
- **Handler** — for zoned plant orders `registry-work-order-planting.ts:2173` computes
  `plantingRotationQuality` from the zone history; `crop-zones.ts:1660` computes
  `rotationPenaltyForZone` used by the agronomy quality pass; `plantZone` stores
  `priorCropHistory` on the zone object and `crop-zone-commit.ts` writes `zoneHistories`.
- **Engine mutation** — `withFieldZoneHistories` mirrors harvest contributions into
  `field.zoneHistories` and `field.fieldHistory`; `writeZones` merges `priorCropHistory` into the
  legacy field history.
- **Scheduler / Night caller** — history is written at work-order completion (harvest/operation),
  not on a Night sweep; the agronomy tick reads it.
- **Persisted state and invariants** — `field.fieldHistory`, `field.zoneHistories`,
  `zone.priorCropHistory`. All bounded by `assertHistoryAndGradedLots`.
- **Observation / alert** — `buildObservation` includes zone `history` rows; `get_field_status`
  publishes the field-level series; `rotationDiversityAdvisory` is a readout.
- **Ledger / NAV settlement** — rotation penalty reaches yield (`cumulativeQuality`) and therefore
  the harvested lot and crop NAV; no direct cash posting.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass for field and zone history writes |
| Effective | pass for rotation penalty and legume credit; partial for zoned re-plan (F-03) |
| Observable | pass |
| Settled / durable | pass (four-season cap, cross-year persistence via `zoneHistories`) |
| Repeatable / economical | not re-probed |

## Findings

- **F-03** (Medium) — dual per-zone history stores diverge on `createFieldZones` re-plan.
- **F-08** (Low) — `rotationPenaltyForZonedStore` in `field-history.ts` has no production caller;
  the live path is `crop-zones.ts#rotationPenaltyForZone`.

