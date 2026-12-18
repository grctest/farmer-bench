# Stage 6 — Crop history and rotation memory (per-zone)

**Verdict: Partially functional** [source-verified].

All named helpers exist in `field-history.ts`: `withFieldHistory:24`, `cropHistorySequence:102`, `yearsSinceHistoryCrop:110`, `rotationAcceptance:149`, `rotationDiversityIndex:214`, `plantingRotationQuality:638`, plus `ROTATION_INTERVAL_YEARS` imported from `crop-quality.ts:1680`. The published rotation arithmetic is enforced: 0.12·interval shortfall, 0.04/yr consecutive capped 0.15, floor 0.7 (`field-history.ts:185-200`); diversity returns `undefined` for empty history (`:218-225`). Zone series are keyed `fieldId:zoneId` (`zoneHistoryKey:255`) and bounded to four seasons. Repeated corn on a zone is penalised and legume/alfalfa/cover predecessors earn a 1.02 quality credit (`legumePredecessorQualityCredit:72-85`).

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Bounded field history (last 4, one row per year) | `field-history.ts#withFieldHistory:24`, `#withFieldHistoryOncePerCropYear:92` | harvest/plant paths; `crop-zone-commit.ts#writeZones:218-235` merges zoned prior history | source-verified |
| Rotation acceptance / diversity | `#rotationAcceptance:149`, `#rotationDiversityIndex:214`, `crop-quality.ts#ROTATION_INTERVAL_YEARS:1680` | `registry-work-order-planting.ts:367,1537,2112`; `rotationDiversityAdvisory:235-247` | source-verified |
| Zone planting quality uses per-zone history | `#plantingRotationQuality:638`, `#zonedRotationPenaltyFactor:538`, `#rotationPenaltyForFieldZone:516` | `registry-work-order-planting.ts:1537,2112`; `agronomy.ts:2042` | source-verified |
| Zone harvest persists history | `crop-zones.ts#harvestZone:1229-1486` → `#appendZoneHistory:1489` → `zoneHistoryContributionsFromZones:1484` | `crop-zone-commit.ts:1077-1124` calls `harvestZone`, `writeZones`, `mirrorHarvestZoneHistories` → `withFieldZoneHistories:593` writes `zoneHistories` + merged `fieldHistory` | source-verified |
| Bounds survive invariants | `invariants-extra.ts#assertHistoryAndGradedLots:2318-2376` | cap 4, non-decreasing year, dedup by `cropId:yearIndex` for zones; called from `assertStateInvariants` | source-verified |
| **Unwired history helpers** | `withZonedHistory:290`, `rotationPenaltyForZonedStore:497`, `rotationPenaltyForZoneHistory:475`, `withFieldAndZoneHistory:408`, `withFieldAndZoneHistoryOncePerCropYear:444`, `mergeZonedStoreToFieldHistory:322`, `historyForZone:268`, `field-zones.ts#appendZonedHistory:414` | no callers outside their own defining files (grep over `src/**/*.ts`) | source-verified |

## Complete trace

- **Public tool + schema.** Planting/harvest work-order tools and `get_field_status`; no public tool exposes `priorCropHistory` directly, but rotation quality/alerts are published in work-order results and observation.
- **Registration + availability.** Work-order entries in `TOOL_REGISTRY`; planting path validates variety and derives rotation from persisted field/zone history (`registry-work-order-planting.ts`).
- **Handler.** `registry-work-order-planting.ts:1537,2112` calls `plantingRotationQuality`; at D/E completion `crop-zone-commit.ts#applyZoneDECommit` calls `plantZone`, and at harvest calls `harvestZone` (`:1081`) then mirrors history (`:1120`).
- **Engine mutation.** `withFieldZoneHistories` writes `zoneHistories[zoneId]` (slice -4, dedup by crop/year) and refreshes `fieldHistory` via `mergeFieldZoneHistoriesToField`; whole-field path uses `withFieldHistory`.
- **Scheduler/Night caller.** `agronomy.ts:2042` applies `zonedRotationPenaltyFactor` in per-tick quality; Night does not prune history.
- **Persisted state + invariants.** `FieldState.fieldHistory`, `zoneHistories`, `zones[].priorCropHistory`; `assertHistoryAndGradedLots` enforces bounds.
- **Observation/alert.** `rotationDiversityAdvisory` and crop-quality/rotation alerts in observation; `plantingRotationQuality` result echoed in plant work-order data.
- **Ledger/NAV.** Rotation quality scales yield at harvest → lot quantity/value → inventory and sale; no direct ledger posting.
- **Exact source symbol set.** `field-history.ts:24-46,102-126,149-225,235-247,255,268-447,475-561,569-622,638-678`; `crop-quality.ts:1680`; `crop-zones.ts:1229-1506`; `crop-zone-commit.ts:218-255,1077-1124`; `registry-work-order-planting.ts:367,1537,2112`; `agronomy.ts:2042`; `invariants-extra.ts:2318-2376`.

**Findings:** ZONE-B (Medium) — `createFieldZones` discards the refreshed `fieldHistory` on re-plan (stage 2). ZONE-C (Low) — `assertHistoryAndGradedLots` does not assert that merged field history equals the authoritative zone series. Historical ZONE-B ("`withZonedHistory` appends vs merge latest-per-year wins") is **resolved by re-derivation**: `withZonedHistory` is unwired, so no live lag arises from that specific pair; the live writer is `withFieldZoneHistories`.
