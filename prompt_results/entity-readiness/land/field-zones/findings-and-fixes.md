# Findings and fixes — field zones
Ranking: Critical 0, High 0, Medium 2, Low 1. Every finding is source-verified; none runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.
### F-05 — Zone roll-up factor is published in a read view but is not itself a settlement input [Medium]

- **Evidence (source-verified):** field-zones.ts#fieldZonesYieldFactor and #rollupZoneScalars are consumed only inside describeManagementZoneSeam (lines 543-544), which builds the observation rows. No yield or scoring call site reads the roll-up; per-zone yield reaches stands separately through validateZonePlant's yieldPotentialPct. Under realism_v1 the zones are observable and plant-time effective, but the advertised roll-up into field yield/NAV is a read-side summary.

- **Exact fix:** Consume the roll-up factor in crop-valuation.ts#growingCropValueCents / scoring.ts when zones are present under realism_v1, keeping absent-zone standard state bit-identical.

- **Symbol targets:** engine/field-zones.ts#fieldZonesYieldFactor/#rollupZoneScalars; engine/realism/zone-nav.ts#zoneCropValues

- **Positive regression scenario:** A six-zone field's rolled-up yield potential changes its growing-crop NAV exactly once and matches the sum of per-zone values.

- **Negative regression scenario:** A standard field with no zones key produces identical NAV with and without the realism module loaded.


### F-04 — Rotation-quality helper chain has no live caller [Medium]

- **Evidence (source-verified):** field-history.ts#plantingRotationQuality is used only by field-history.ts#withPlantingHistoryQuality, which has no call site in current source. The planting work-order builder instead publishes advisory `rotationIntervalYears`/`rotationViolated` facts (registry-work-order-planting.ts:227-305), so the published quality credit/penalty does not reach establishment. rotationAcceptance is live through crop-zones.ts#rotationPenaltyForZone (line 1113), so the penalty itself is not wholly dead.

- **Exact fix:** Call withPlantingHistoryQuality from the crop-completion establishment path (crop-completion.ts) so history-derived quality changes the stand's initialQuality, and surface the factor in get_field_status.

- **Symbol targets:** engine/field-history.ts#plantingRotationQuality/#withPlantingHistoryQuality; tools/registry-work-order-planting.ts

- **Positive regression scenario:** A legume/alfalfa/cover predecessor raises initial stand quality by the published factor and the value persists on the stand.

- **Negative regression scenario:** Repeated corn on the same field lowers initial quality by the published acceptance factor and a missing history stays neutral.


### F-10 — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves [Low]

- **Evidence (source-verified):** The Nov-26 audit packs recorded drainageAssessmentCents/seedProductionContractCents/practicePremiumCentsPerAcre, cropShareSettlementCents, leaseEarlyTerminationCents and leaseImprovementCompensationCents as dead, and said get_field_status/get_land_auctions omit parcel features and soil class. Current source shows live callers at observability.ts:545-557 and leases.ts:1363/1578/1592, and soilClass/parcelFeatures at observability.ts:529-544 and land-auctions.ts:187-198. Those findings are historical, not current.

- **Exact fix:** No source fix. Regenerate or annotate the dated packs so readers do not grade fixed behavior as an open defect.

- **Symbol targets:** tools/registry/observability.ts; tools/registry/leases.ts; tools/registry/land-auctions.ts

- **Positive regression scenario:** A current re-audit marks those items FIXED with the exact live caller lines.

- **Negative regression scenario:** A regression that removes any of those callers re-opens the finding; absence of the caller in a dated pack is not evidence of absence in current source.

