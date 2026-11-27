# Stage 1: Orientation

## Verdict

**Partially functional.** Status reads are live and now consume a broader AU authority than the prompt assumes; the source-verified applicability seam contradicts the prior audit claim that the threshold is unreachable.

## Public surface and trace

- **Public tool / action:** get_mmp_status (*), get_manure_applications (*), manage_manure action=status (M/A/E), get_field_status (*)
- **Exact schema / aliases:** get_mmp_status: name/action get_mmp_status, phase *, no args; file_report accepts report_type/reportType; manage_manure reads action/verb aliases.
- **Registration & availability predicate:** complianceToolEntries (tools/registry/compliance.ts:446); manureStorageToolEntries (tools/registry/manure-storage.ts:27), domain field_work, phase M/A/E, no manure-domain prerequisite; observeToolEntries (tools/registry/observe.ts:297).
- **Handler:** tools/registry/compliance.ts:671 get_mmp_status -> manureManagementStatus(state, catalog.animals); tools/registry/manure-storage.ts status case.
- **Engine mutation:** None (read-only). manureManagementStatus (engine/manure-management.ts:107) computes effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits) at :150, including configured CFO facilities (:111-126), housings with facilityId, and manureStorageAnimalUnits (:141).
- **Scheduler / Night caller:** N/A (read path). mmpCadenceView (manure-storage.ts:1025) is consumed at :972 by the alert view.
- **Persisted state & invariants:** extendedSystems.compliance.manureManagementPlan; extendedSystems.manureStorage.facilities. Invariants: assertManureStorageState (state/invariants-extra.ts:1129), assertStateInvariants (state/invariants.ts:104).
- **Observation / alert:** manureAlerts (manure-storage.ts:919) via observe-views.ts:170; notices for overflow (manure-storage.ts:472-486).
- **Ledger / NAV settlement:** computeNav (scoring.ts:757); scoring-nav-helpers.ts:83 reads plan.filings.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry per tool; phase/domain correct (source-verified). |
| Reachable | No hidden domain gate on status tools; applicable even pre-filing (source-verified). |
| Executed | Dispatcher routes to static handler (source-verified, not probed). |
| Effective | AU authority includes storage + herd, not just installed CFO capacity (source-verified). |
| Observable | manureAlerts and get_mmp_status disclose fill/fee; cadence flags are in a different view (source-verified). |
| Settled | Read path only; no cash mutation (source-verified). |
| Repeatable | Read-only; no cycle required (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| MMP threshold 500 AU, required when effective AU > 500 | source-verified | engine/manure-management.ts:12, :151 |
| Opening CFO facility contributes 400 AU; apiary yard 0 AU | source-verified | catalog/data/animals/animals.json facility_swine_finisher_small (1000*0.4), facility_apiary_yard (is_cfo false) |
| Registered storage contributes 1/25 AU per kg of capacity | source-verified | engine/manure-management.ts:33-54; engine/calibrated-livestock.ts:62 (beef_cow_calf 25 kg/day) |
| Annual-update enforcement reported unconfigured despite live sweep | source-verified | manure-management.ts:201 vs compliance.ts:557 and lending-night.ts:124 |
| Status tool is read-only and fee-free | source-verified | tools/registry/compliance.ts:665-685 |

## Notes

Correction to prior report: the v6 README line "MMP 500 AU threshold unreachable from 400 AU opening capacity; no tool writes design capacity" is stale. Current manureManagementStatus adds manureStorageAnimalUnits and housings; registerManureFacility writes capacityKg. Rough arithmetic: ~2,525 kg lagoon capacity (≈2,020 cents) lifts 400 AU above 500 — source-derived, not probed.
