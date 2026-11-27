# Findings and fixes — hill quarter 160
Ranking: Critical 0, High 2, Medium 3, Low 1. Every finding is source-verified against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.
### F-01 — Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump [High]

- **Evidence (source-verified):** parcel-transfers.ts#revaluedLandQuoteCents returns the book quote when yearIndex===0 (catalog opening is yearIndex 0, clock.ts:77). Opening year-0 purchases therefore post capitalGainCents=0 all season. From yearIndex 1 the helper overwrites the quote with farmlandValueCentsPerAcre() midpoint = 1,215,000c/ac (calibrated-finance.ts:576), 1.6x-6.8x the catalog prices (180,000-790,000c/ac), and `revaluedLandQuoteCents` deliberately never persists the mark. `leases.ts#sell_land` uses it live at line 833 and posts the gain to other_income at 888-896.

- **Exact fix:** Persist a bounded, state-derived annual land-value index on LandParcelState.marketValueCents and have sell_land quote that mark; remove the yearIndex-0 short-circuit and the hard jump to a calibrated midpoint that is unrelated to the parcel's catalog purchase price.

- **Symbol targets:** engine/parcel-transfers.ts#revaluedLandQuoteCents; engine/calibrated-finance.ts#farmlandValueCentsPerAcre; tools/registry/leases.ts#sell_land

- **Positive regression scenario:** A held parcel sold after a published, persisted appreciation posts one other_income gain equal to saleQuote - recordedBasis, and the mark survives a tick and a snapshot.

- **Negative regression scenario:** A same-season (yearIndex 0) sale posts capitalGainCents 0 and no other_income leg; a forged salePriceCents is echoed in ignoredArgs and does not change the quote.


### F-02 — Financed purchase lets the caller pick the down payment with no published LTV or lender gate [High]

- **Evidence (source-verified):** leases.ts:582-603: with `financed:true`, downPaymentCents is `numberArg(input,'amountCents',0)`, bounded only to (0,totalCents]; mortgageCents = totalCents - downPaymentCents is written to LandParcelState.mortgageBalanceCents (line 654) and credited to the term_loan ledger (629-637). No credit.ts#creditDecision, borrowingBaseCents or LTV floor is consulted, so a 1-cent down payment buys a 240-acre parcel. scoring.ts:1188 subtracts the full mortgage from NAV while the full market value is counted as an asset.

- **Exact fix:** Derive the minimum down payment from state (credit.ts#eligibleCollateralCents / borrowingBaseCents) with a published LTV floor and ignore caller amountCents below it, echoing the override in ignoredArgs.

- **Symbol targets:** tools/registry/leases.ts#buy_land (financed branch); engine/credit.ts#borrowingBaseCents; engine/scoring.ts#outstandingObligationsCents

- **Positive regression scenario:** A 20% state-derived down payment posts one mortgageBalanceCents and term_loan credit, and NAV counts equity once.

- **Negative regression scenario:** A 1-cent down payment is refused with VALIDATION_ERROR naming the LTV floor and leaves state and ledger byte-identical.


### F-03 — Land-rights helpers are live only as advisory read quotes, not settlement [Medium]

- **Evidence (source-verified):** drainageAssessmentCents/seedProductionContractCents/practicePremiumCentsPerAcre are called from observability.ts#get_field_status in `landRightsAdvisory` (lines 545-557) with the explicit note 'advisory only, no ledger posting'. Their existence as live callers corrects the dated audit claim that they are dead, but no Night pass or tool consumes the quotes for cash/NAV; land-water.md presents them as part of the land-rights set.

- **Exact fix:** Either wire the quotes into a priced settlement (e.g. tile-install Night assessment via tile-drainage.ts#installTile) or label them explicitly advisory in land-water.md so the implementation map matches shipped behavior.

- **Symbol targets:** tools/registry/observability.ts#get_field_status; engine/parcel-transfers.ts#drainageAssessmentCents; lat.md/land-water.md#Leases

- **Positive regression scenario:** Installing tile on the parcel posts a single assessed debit derived from the published band and appears in NAV/observation.

- **Negative regression scenario:** A field without tile reports drainageAssessmentCents 0 and no ledger entry; a caller-supplied assessment is ignored.


### F-04 — Rotation-quality helper chain has no live caller [Medium]

- **Evidence (source-verified):** field-history.ts#plantingRotationQuality is used only by field-history.ts#withPlantingHistoryQuality, which has no call site in current source. The planting work-order builder instead publishes advisory `rotationIntervalYears`/`rotationViolated` facts (registry-work-order-planting.ts:227-305), so the published quality credit/penalty does not reach establishment. rotationAcceptance is live through crop-zones.ts#rotationPenaltyForZone (line 1113), so the penalty itself is not wholly dead.

- **Exact fix:** Call withPlantingHistoryQuality from the crop-completion establishment path (crop-completion.ts) so history-derived quality changes the stand's initialQuality, and surface the factor in get_field_status.

- **Symbol targets:** engine/field-history.ts#plantingRotationQuality/#withPlantingHistoryQuality; tools/registry-work-order-planting.ts

- **Positive regression scenario:** A legume/alfalfa/cover predecessor raises initial stand quality by the published factor and the value persists on the stand.

- **Negative regression scenario:** Repeated corn on the same field lowers initial quality by the published acceptance factor and a missing history stays neutral.


### F-05 — Zone roll-up factor is published in a read view but is not itself a settlement input [Medium]

- **Evidence (source-verified):** field-zones.ts#fieldZonesYieldFactor and #rollupZoneScalars are consumed only inside describeManagementZoneSeam (lines 543-544), which builds the observation rows. No yield or scoring call site reads the roll-up; per-zone yield reaches stands separately through validateZonePlant's yieldPotentialPct. Under realism_v1 the zones are observable and plant-time effective, but the advertised roll-up into field yield/NAV is a read-side summary.

- **Exact fix:** Consume the roll-up factor in crop-valuation.ts#growingCropValueCents / scoring.ts when zones are present under realism_v1, keeping absent-zone standard state bit-identical.

- **Symbol targets:** engine/field-zones.ts#fieldZonesYieldFactor/#rollupZoneScalars; engine/realism/zone-nav.ts#zoneCropValues

- **Positive regression scenario:** A six-zone field's rolled-up yield potential changes its growing-crop NAV exactly once and matches the sum of per-zone values.

- **Negative regression scenario:** A standard field with no zones key produces identical NAV with and without the realism module loaded.


### F-10 — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves [Low]

- **Evidence (source-verified):** The Nov-26 audit packs recorded drainageAssessmentCents/seedProductionContractCents/practicePremiumCentsPerAcre, cropShareSettlementCents, leaseEarlyTerminationCents and leaseImprovementCompensationCents as dead, and said get_field_status/get_land_auctions omit parcel features and soil class. Current source shows live callers at observability.ts:545-557 and leases.ts:1363/1578/1592, and soilClass/parcelFeatures at observability.ts:529-544 and land-auctions.ts:187-198. Those findings are historical, not current.

- **Exact fix:** No source fix. Regenerate or annotate the dated packs so readers do not grade fixed behavior as an open defect.

- **Symbol targets:** tools/registry/observability.ts; tools/registry/leases.ts; tools/registry/land-auctions.ts

- **Positive regression scenario:** A current re-audit marks those items FIXED with the exact live caller lines.

- **Negative regression scenario:** A regression that removes any of those callers re-opens the finding; absence of the caller in a dated pack is not evidence of absence in current source.

