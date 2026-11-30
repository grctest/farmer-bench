# Findings and fixes — CRP-ready strip 35 (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 8 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

### L-01 — Module-private constants are cited as public symbols [Low]

- **Evidence (SV):** `SOIL_QUALITY_CENTS_PER_ACRE` (scoring.ts:251), `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` and `COMMODITY_CYCLE_MIN/MAX` (lease-engine.ts:644-648) are live but declared `const` and not exported, while docs cite them as named symbols.
- **Exact fix:** Export the constants or label them internal in the implementation map.
- **Symbol targets:** `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE; engine/lease-engine.ts#AUCTION_CAP_RATE/#SOIL_RENT_MULTIPLIER/#COMMODITY_CYCLE_MIN`
- **Positive regression:** A provider can read the published constant through the public API and the value matches source.
- **Negative regression:** No audit records an importable symbol that is module-private.

### L-02 — Land-rights quotes are advisory read values, not settlement [Medium]

- **Evidence (SV):** `landRightsAdvisory` (observability.ts:552-564) computes drainage assessment, practice premium and seed-production quote with the note "advisory only, no ledger posting". No Night pass or tool posts these to cash/NAV; `lat.md/land-water.md` does not label them advisory-only.
- **Exact fix:** Wire the quotes into a priced settlement (e.g. tile-install Night assessment) or label them explicitly advisory in the design docs.
- **Symbol targets:** `tools/registry/observability.ts#get_field_status; engine/parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre`
- **Positive regression:** Installing tile posts one assessed debit derived from the published band and appears in NAV/observation.
- **Negative regression:** A field without tile reports assessment 0 and no ledger entry; a caller-supplied assessment is ignored.

### L-03 — Parcel-attributable profit is not established [Low]

- **Evidence (SV):** No fixed-seed counterfactual in source isolates this parcel; the committed scripted-year baseline is whole-farm. Runtime was not re-probed, so technical reachability is source-derived but economic viability is not claimed.
- **Exact fix:** Add a dated probe artifact with explicit parcel attribution; keep it separate from the whole-farm reference.
- **Symbol targets:** `docs/reference/scripted-year-baseline.json (committed-artifact); engine/scoring.ts#computeNav`
- **Positive regression:** A probe reports parcel-level margin and NAV change for the fixed seed.
- **Negative regression:** No scripted whole-farm profit figure is presented as this parcel’s profit.

### L-04 — Harvest writes per-zone history inline but does not refresh field.zoneHistories [Medium]

- **Evidence (SV):** `harvestZone` appends `zone.priorCropHistory` (crop-zones.ts:1038) and returns `zoneHistoryContributions` (crop-zones.ts:886,1084), but that return field has no consumer. `writeZones` merges histories into `field.fieldHistory` (crop-zone-commit.ts:131-157); `field.zoneHistories` is only refreshed by an explicit zone commit (field-zones.ts:504). `zonedRotationPenaltyFactor` (agronomy.ts:1507) reads `field.zoneHistories`, so the per-zone penalty can lag a harvest until a zone commit runs.
- **Exact fix:** Consume `zoneHistoryContributions` in `writeZones` via `withFieldZoneHistories`, keeping zone-less standard fields bit-identical.
- **Symbol targets:** `engine/crop-zones.ts#harvestZone#zoneHistoryContributions; engine/crop-zone-commit.ts#writeZones; engine/field-history.ts#withFieldZoneHistories; engine/agronomy.ts#zonedRotationPenaltyFactor`
- **Positive regression:** A legume harvested in a zone changes that zone’s next stand quality by the published factor without a separate zone commit and persists across seasons.
- **Negative regression:** Repeated corn in a zone leaves the zoned penalty stale (factor 1) until a zone commit — the regression signal.

### L-05 — Three documented history helpers have no production caller [Low]

- **Evidence (SV):** `withFieldHistoryOncePerCropYear` (field-history.ts:55), `withPlantingHistoryQuality` (field-history.ts:589) and `rotationPenaltyForZone` (crop-zones.ts:1109) are exported but uncalled. The live quality path is `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` in agronomy.ts:1503-1510, so yield is affected — the gap is helper/document drift.
- **Exact fix:** Wire the once-per-crop-year guard into field/zone harvest writes, or remove the helpers and the doc claims.
- **Symbol targets:** `engine/field-history.ts#withFieldHistoryOncePerCropYear/#withPlantingHistoryQuality/#plantingRotationQuality; engine/crop-zones.ts#rotationPenaltyForZone`
- **Positive regression:** A repeat-cut crop appends at most one field-history row per crop-year through the live path.
- **Negative regression:** A duplicate same-year harvest is a no-op with a specific code rather than a second bounded-store row.

### L-06 — No invariant rejects out-of-order or duplicate crop-history rows [Medium]

- **Evidence (SV):** `assertStateInvariants` checks duplicate ids and year ranges for several collections but has no `fieldHistory`/`zoneHistories` ordering or duplicate `(cropId,yearIndex)` guard. Bounding relies on `slice(-4)` in `withFieldHistory` (field-history.ts:24) and `appendZoneHistory` (crop-zones.ts:1109); the dedup helper is unwired (L-05).
- **Exact fix:** Add an invariant that each fieldHistory/zoneHistories series is date-ordered with no duplicate (fieldId,zoneId,cropId,yearIndex).
- **Symbol targets:** `engine/state/invariants.ts#assertStateInvariants; engine/field-history.ts#withFieldHistory; engine/crop-zones.ts#appendZoneHistory`
- **Positive regression:** A well-formed four-season history passes `assertStateInvariants` across a tick and a snapshot.
- **Negative regression:** A replayed harvest writes a second row or an out-of-order entry and the invariant throws with a specific code.

### L-07 — Catalog acquisition basis is narrower than the prompt premise [Low]

- **Evidence (SV):** `crp_ready_strip_35` has `annual_rent_cents_per_acre=null`, `purchase_price_cents_per_acre=180000` (parcels.json:52-60). No starting lease; rent must come from an engine auction quote. `fsaEligibility` is live (programs.ts:168 → registry/programs.ts:663, registry/observe.ts:1292).
- **Exact fix:** Disclose the actual catalog basis (or add the missing rent/price row) in the prompt and design docs; do not assume a dual lease/purchase basis.
- **Symbol targets:** `src/farmbench/catalog/data/parcels.json; tools/registry/leases.ts#buy_land; tools/registry/land-auctions.ts#get_land_auctions`
- **Positive regression:** Docs state the correct acquisition basis for this parcel and the tool response matches it.
- **Negative regression:** No audit assumes a catalog rent or price row that does not exist.

### CRP-01 — CRP enrollment effects are read-only response data, not a cash settlement [Low]

- **Evidence (SV):** `crpEnrollmentEffects` (programs.ts:513) is now live at registry/leases.ts:1739 in the enrollment response, resolving the "no production caller" premise. It still only reports plantable/insurance/rent-acre effects; no CRP annual payment is posted through `postLedgerEntry` in that path (the payment appears as `annualPaymentCents` data only).
- **Exact fix:** Post the annual payment once through the ledger or label the value advisory in the design docs.
- **Symbol targets:** `engine/programs.ts#crpEnrollmentEffects; tools/registry/leases.ts#enroll_crp; engine/ledger.ts#postLedgerEntry`
- **Positive regression:** Enrolling posts one dated CRP payment and the acre effects match state.
- **Negative regression:** Unenrolling or a second enrollment posts no second payment and leaves cash unchanged.

## Resolved since the prior audit

- **Documented-but-dead land helpers now have callers.** Closed by `parcel-transfers.ts#drainageAssessmentCents/#seedProductionContractCents/#practicePremiumCentsPerAcre, leases.ts#cropShareSettlementCents/#leaseEarlyTerminationCents/#leaseImprovementCompensationCents`; formerly dead helpers are live in observability and lease registries.
- **Lease notice / renewal / renegotiation chain live.** Closed by `lease-engine.ts#LEASE_NOTICE_DAY/#LEASE_INSTALLMENT_DAYS, land-auctions.ts#request_rent_renegotiation, financial-lifecycle.ts#expireRentRenegotiations`; notice, renewal and renegotiation reach production callers.
- **Field status and auction reads expose soil class and parcel features.** Closed by `tools/registry/observability.ts#get_field_status + tools/registry/land-auctions.ts#get_land_auctions`; soilClass and parcelFeatures are published on live reads.
- **Capital gain is a bounded state-derived revaluation.** Closed by `parcel-transfers.ts#revaluedLandQuoteCents live in buy_land / sell_land`; the unbounded year>=1 jump is gone.
- **Financed purchase enforces an LTV minimum down payment.** Closed by `parcel-transfers.ts#PARCEL_MAX_LTV_PCT / #parcelMinimumDownPaymentCents live in registry/leases.ts#buy_land`; a below-floor down payment is clamped and echoed in ignoredArgs.
- **Per-zone stands and zone yield roll-up reach NAV and quality.** Closed by `scoring.ts#computeNav -> realism/zone-nav.ts#zoneCropValues; agronomy.ts#zonedRotationPenaltyFactor; field-zones.ts#withFieldZoneHistories`; zoned stands are priced and rotation penalties are live.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
