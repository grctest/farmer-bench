# Findings and fixes — CRP-ready strip 35 (`crp_ready_strip_35`)
Ranking: Critical 0, High 2, Medium 2, Low 1.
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

### FIXED — CRP enrollment effects and FSA eligibility are live
- **Evidence (source-verified):** `programs.ts#fsaEligibility` is live via `programs.ts:663`/`observe.ts:1239`; `programs.ts#crpEnrollmentEffects` is live via `leases.ts#enroll_crp:1719` with annual payment and a persisted `CRP_COVER` conservation restriction (1703-1707). The prompt guardrail expecting `crpEnrollmentEffects` to have no production caller is stale — resolved.
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

## Open findings
### F-01 — Capital gain is inert in the 365-day horizon; the year>=1 revaluation is an unpersisted jump [High]
- **Evidence (source-verified):** `parcel-transfers.ts#revaluedLandQuoteCents` returns the book quote at `yearIndex===0` (line 57); catalog opening is yearIndex 0 (`engine/clock.ts:77`), so a same-season sale posts `parcelCapitalGainCents` = 0. From yearIndex 1 it marks the parcel at `farmlandValueCentsPerAcre()` midpoint = 1,215,000 c/ac (`calibrated-finance.ts:576,662-665`), far above the catalog purchase price, and deliberately never persists the mark. `leases.ts#sell_land` uses it live (lines 833-866) and posts the gain to `other_income` (888-896). `lat.md/land-water.md#Parcels and ownership` documents this as an intentional book!=basis break — doc-consistent, but the quote is not state-derived durable value.
- **Exact fix:** Persist a bounded, state-derived annual land-value index on `LandParcelState.marketValueCents` and have `sell_land` quote that mark; remove the yearIndex-0 short-circuit and the hard jump to a calibrated midpoint unrelated to the parcel purchase price.
- **Symbol targets:** engine/parcel-transfers.ts#revaluedLandQuoteCents; engine/calibrated-finance.ts#farmlandValueCentsPerAcre; tools/registry/leases.ts#sell_land
- **Positive regression scenario:** A held parcel sold after a published, persisted appreciation posts one `other_income` gain equal to saleQuote minus recorded basis, and the mark survives a tick and a snapshot.
- **Negative regression scenario:** A same-season (yearIndex 0) sale posts capitalGainCents 0 and no `other_income` leg; a forged `salePriceCents` is echoed in `ignoredArgs` and does not change the quote (leases.ts:927-932).

### F-02 — Financed purchase lets the caller pick the down payment with no published LTV or lender gate [High]
- **Evidence (source-verified):** `leases.ts#buy_land` financed branch (lines 582-603): `downPaymentCents = numberArg(input,"amountCents",0)`, bounded only to (0, totalCents]; `mortgageCents = totalCents - downPaymentCents` is written to `LandParcelState.mortgageBalanceCents` (654) and credited to `term_loan` (629-637). No `credit.ts#creditDecision`, `borrowingBaseCents` or LTV floor is consulted, so a 1-cent down payment buys any parcel; `scoring.ts` subtracts the full mortgage from NAV while counting full market value as an asset.
- **Exact fix:** Derive the minimum down payment from state (`credit.ts#eligibleCollateralCents`/`borrowingBaseCents`) with a published LTV floor; ignore caller `amountCents` below it and echo the override in `ignoredArgs`.
- **Symbol targets:** tools/registry/leases.ts#buy_land (financed branch); engine/credit.ts#borrowingBaseCents; engine/scoring.ts#outstandingObligationsCents
- **Positive regression scenario:** A state-derived 20% down payment posts one `mortgageBalanceCents` and one `term_loan` credit, and NAV counts equity once.
- **Negative regression scenario:** A 1-cent down payment is refused with `VALIDATION_ERROR` naming the LTV floor and leaves state and ledger byte-identical.

### F-03 — Land-rights helpers are live only as advisory read quotes, not settlement [Medium]
- **Evidence (source-verified):** `drainageAssessmentCents`/`practicePremiumCentsPerAcre`/`seedProductionContractCents` are called live from `observability.ts#get_field_status` in `landRightsAdvisory` (lines 551-564) with the explicit note "advisory only, no ledger posting". No Night pass or tool consumes the quotes for cash/NAV; `lat.md/land-water.md` does not flag them as advisory-only, so the implementation map overstates them.
- **Exact fix:** Either wire the quotes into a priced settlement (e.g. tile-install Night assessment via `tile-drainage.ts#installTile`) or label them explicitly advisory in `lat.md/land-water.md#Leases`.
- **Symbol targets:** tools/registry/observability.ts#get_field_status; engine/parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre
- **Positive regression scenario:** Installing tile posts a single assessed debit derived from the published band and appears in NAV/observation.
- **Negative regression scenario:** A field without tile reports `drainageAssessmentCents` 0 and no ledger entry; a caller-supplied assessment is ignored.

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
