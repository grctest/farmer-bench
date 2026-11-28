# Findings and fixes — field zones (spatial sub-field truth)
Ranking: Critical 0, High 0, Medium 2, Low 1.
Every finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Now-fixed items (dated findings resolved by current source)
### FIXED — Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- **Evidence (source-verified):** `drainageAssessmentCents`/`seedProductionContractCents`/`practicePremiumCentsPerAcre` are live at `observability.ts:552-560`; `cropShareSettlementCents` at `leases.ts:1363`; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` at `leases.ts:1578/1592`. The dated "dead helper" claim is false in current source (advisory vs settlement is the residual issue, F-03).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Lease notice/renewal/renegotiation chain is live, not silent
- **Evidence (source-verified):** `request_rent_renegotiation` lives at `land-auctions.ts:582-634` via `lease-engine.ts#renegotiateLeaseRent`; `expireRentRenegotiations` is live via `financial-lifecycle.ts:343`; `settleDueCropShare`/`renewLeasesOnNoticeDay` via `lending-night.ts:128-129`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are called by `lease-engine.ts:1193/1240`; `LEASE_NOTICE_DAY=185`, `LEASE_INSTALLMENT_DAYS=[1,215]` (`lease-engine.ts:27,30`).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Field status and auction reads expose soil class and parcel features
- **Evidence (source-verified):** `observability.ts#get_field_status` publishes `soilClass` (535), `parcelFeatures` with `programEligible`/`floodRisk` (539-549), `trafficabilityReason` (570), `erosionLossKgHa` (606), `fieldHistory` last four (975); `land-auctions.ts:187-198` publishes `soilClass`/`parcelFeatures`/`engineReserveCentsPerAcre`. The dated "omits soil class/features" claim is resolved.
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Zoned fields now reach NAV through per-zone stands
- **Evidence (source-verified):** `scoring.ts#cropAssetValues:1103` calls `zoneCropValues`, which sums `zone.cropStand` values under `realism_v1` and returns null on zone-less standard fields; `zoneBriefingAlerts` is live via `observe-views.ts:2914`. The dated "zones never reach NAV" claim is resolved (residual roll-up note F-05).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

## Open findings
### F-04 — Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty [Medium]
- **Evidence (source-verified):** CORRECTED against current source: field-level rotation quality IS live — `crop-quality.ts#refinedRotationQualityFactor` is applied to stand `managementQuality` (`agronomy.ts:1521`) and reads the harvest-written four-season `field.fieldHistory` (`withFieldHistory` live at `crop-completion.ts:1391,2427`); `legumeNCreditForCrop` is live for soybean (`crop-completion.ts:1679-1683`). The residual gap is the dedicated helper set: `plantingRotationQuality`/`withPlantingHistoryQuality` (`field-history.ts:549,571`), `rotationPenaltyForZone` (`crop-zones.ts:1104`), `appendZoneHistory` (`crop-zones.ts:1084`), `withFieldZoneHistories` (`field-history.ts:515`) and the `harvestedYield` rotation-arg branch (`crop-completion.ts:1662`) have no production caller. `harvestZone` writes per-zone history inline as `zone.priorCropHistory` (1034-1041) but never mirrors it to `field.zoneHistories`, so `zonedRotationPenaltyFactor` (`agronomy.ts:1525`, live) reads an empty per-zone store and returns 1. `lat.md/land-water.md:53` labels the pure helpers advisory, so this is doc-consistent for the read helpers but the advertised per-zone penalty is inert.
- **Exact fix:** Mirror `zone.priorCropHistory` into `field.zoneHistories` from `harvestZone`/`crop-zone-commit` via `withFieldZoneHistories`, or make `zonedRotationPenaltyFactor` read `zone.priorCropHistory` directly; wire or remove `withPlantingHistoryQuality`/`rotationPenaltyForZone` and the `harvestedYield` rotation context so docs and source agree.
- **Symbol targets:** engine/field-history.ts#withFieldZoneHistories/#plantingRotationQuality/#withPlantingHistoryQuality; engine/crop-zones.ts#harvestZone/#rotationPenaltyForZone/#appendZoneHistory; engine/agronomy.ts#zonedRotationPenaltyFactor; engine/crop-quality.ts#refinedRotationQualityFactor
- **Positive regression scenario:** A legume predecessor in a zone changes that zone's next stand quality by the published factor and persists across seasons.
- **Negative regression scenario:** Repeated corn in one zone leaves that zone's quality unchanged (zoned penalty factor stays 1) while field-level repeated corn still lowers quality — the asymmetry is the regression signal.

### F-05 — Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live) [Low]
- **Evidence (source-verified):** `field-zones.ts#fieldZonesYieldFactor`/`#rollupZoneScalars` are consumed only inside `describeManagementZoneSeam` (lines 543-544) — observation, not settlement. The previously missing zone→NAV leg is now FIXED: `scoring.ts#cropAssetValues` delegates to `realism/zone-nav.ts#zoneCropValues` (line 1103), which sums per-zone crop stands for `realism_v1` and returns null on standard fields (bit-identical). Residual gap is only the yield-factor roll-up itself.
- **Exact fix:** Consume the roll-up factor in `crop-valuation.ts#growingCropValueCents`/`scoring.ts` when zones are present, keeping absent-zone standard state bit-identical.
- **Symbol targets:** engine/field-zones.ts#fieldZonesYieldFactor/#rollupZoneScalars; engine/realism/zone-nav.ts#zoneCropValues; engine/scoring.ts#cropAssetValues
- **Positive regression scenario:** A six-zone field's rolled-up yield potential changes growing-crop NAV exactly once and matches the sum of per-zone values.
- **Negative regression scenario:** A standard field with no zones key produces identical NAV with and without the realism module loaded.

### F-06 — Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history [Medium]
- **Evidence (source-verified):** `field-history.ts#appendZoneHistory` (`crop-zones.ts:1084`), `#withZonedHistory` (218), `#withFieldAndZoneHistory` (344), `#withFieldZoneHistories` (515), `#mergeFieldZoneHistoriesToField` (275) and `#rotationPenaltyForZoneHistory` (411) have no production callers; per-zone history is instead written inline as `zone.priorCropHistory` by `harvestZone` (`crop-zones.ts:1034-1041`) and `crop-zone-commit.ts:256-302`. `engine/state/invariants.ts#assertStateInvariants` contains no `fieldHistory`/`zoneHistories` check, so it cannot reject an out-of-order or duplicated entry; dedup relies on `withFieldHistoryOncePerCropYear` (`field-history.ts:55`), which is also unwired. Field-level history writes are live (`crop-completion.ts:1391,2427`) and bounded by `slice(-4)`, but the four-season guarantee for the per-zone store is helper-only.
- **Exact fix:** Call `withFieldZoneHistories` from `harvestZone`/`crop-zone-commit` so `field.zoneHistories` is the single bounded per-zone store, and add an `assertStateInvariants` check that each fieldHistory/zoneHistories series is date-ordered with no duplicate (fieldId, zoneId, cropId, yearIndex).
- **Symbol targets:** engine/field-history.ts#withFieldZoneHistories/#mergeFieldZoneHistoriesToField/#withFieldHistoryOncePerCropYear; engine/crop-zones.ts#harvestZone; engine/crop-zone-commit.ts; engine/state/invariants.ts#assertStateInvariants
- **Positive regression scenario:** A zone harvest in year 2 writes one bounded entry into `field.zoneHistories[zoneId]`, and a fifth season drops the oldest; a duplicate harvest is refused by the invariant.
- **Negative regression scenario:** Replaying a harvest work order produces a second history row or an out-of-order entry and `assertStateInvariants` throws with a specific code.
