# Findings and fixes — manure pit (`pit`)
Ranking: Critical 0, High 0, Medium 1, Low 1. Every finding is source-verified; none runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.
### F-09 — Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live [Medium]

- **Evidence (source-verified):** advanceManureStorageNight (manure-storage.ts:444-490) fills each facility from `manureReconciliation(state).fillKg / facilityCount`, not dailyManureKg; dailyManureKg is used by the read tool (tools/registry/manure-storage.ts:78). Contrary to the prompt's guardrail, both waste-system.ts#manureStorageSafe (manure-storage.ts:947; tools/registry/manure.ts:595) and manure-storage.ts#manureReconciliation have live callers. The dated 'dead helper' claim is therefore stale; the residual issue is a dual authority for generation and display.

- **Exact fix:** Make herdManureKg the single generation authority used by both the Night fill and the status read, documenting dailyManureKg as a display projection, or consolidate the two helpers.

- **Symbol targets:** engine/manure-storage.ts#advanceManureStorageNight/#dailyManureKg; engine/waste-system.ts#manureStorageSafe

- **Positive regression scenario:** The nightly mass added equals the status readout's daily generation times the number of days, and a second Night pass does not double-fill.

- **Negative regression scenario:** With no herd and no haul, the fill is zero and the facility balance is unchanged; an overflow posts one fine and one notice.


### F-10 — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves [Low]

- **Evidence (source-verified):** The Nov-26 audit packs recorded drainageAssessmentCents/seedProductionContractCents/practicePremiumCentsPerAcre, cropShareSettlementCents, leaseEarlyTerminationCents and leaseImprovementCompensationCents as dead, and said get_field_status/get_land_auctions omit parcel features and soil class. Current source shows live callers at observability.ts:545-557 and leases.ts:1363/1578/1592, and soilClass/parcelFeatures at observability.ts:529-544 and land-auctions.ts:187-198. Those findings are historical, not current.

- **Exact fix:** No source fix. Regenerate or annotate the dated packs so readers do not grade fixed behavior as an open defect.

- **Symbol targets:** tools/registry/observability.ts; tools/registry/leases.ts; tools/registry/land-auctions.ts

- **Positive regression scenario:** A current re-audit marks those items FIXED with the exact live caller lines.

- **Negative regression scenario:** A regression that removes any of those callers re-opens the finding; absence of the caller in a dated pack is not evidence of absence in current source.

