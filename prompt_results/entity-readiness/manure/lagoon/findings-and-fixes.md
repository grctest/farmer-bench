# Findings and fixes — manure lagoon

All findings source-verified against current `src/farmbench`; fixes are proposals only. No source file modified.

## F-02 [Critical] Manure lot sale pays cash twice

- Evidence: `engine/manure-storage.ts#haulManure:525-567` credits cash at sale time and mints a lot valued at revenue; `tools/registry/manure.ts#sellBulkLot:104-116` posts a second `cash` debit / `other_income` credit with no inventory cost-basis posting.
- Fix: post `valueRemoved` to an inventory/expense account in `sellBulkLot` or mark lots as `saleSettled` and return registered `ALREADY_SETTLED` on resale.
- Positive regression: one haul-sell plus one lot sale yields a single net cash credit and no saleable lot remains.
- Negative regression: a second lot sale returns `ALREADY_SETTLED` with unchanged cash.

## F-01 [High] Lagoon registration is disconnected from the 1,000 AU review

- Evidence: `manure-storage.ts#registerManureFacility:233-280` writes only `manureStorage`; `manure-management.ts#manureManagementStatus:73-114` computes `animalUnitCapacity` from `compliance.manureFacilities`/`housings`; `compliance.ts#sweepMmpDeadlines:653-699` uses that capacity for the review.
- Fix: map lagoon design capacity to animal units in one authority consumed by both `manureManagementStatus` and `sweepMmpDeadlines`.
- Positive regression: a lagoon over 1,000 AU sets `constructionPermitReviewRequired:true` and quotes 25,000¢.
- Negative regression: a small lagoon leaves the review flag false and no fine posts.

## F-03 [High] Facility mass debited twice on application

- Evidence: `tools/registry/manure.ts#applyManure:612` calls `drawManureFromStorage`; `manure-storage.ts#appliedTodayKg:346-359` + `advanceManureStorageNight:377` debit the same kilograms again.
- Fix: one owner of the drawdown — remove the synchronous call or stop re-debiting already-drawn records.
- Positive regression: a 1,000 kg application reduces lagoon `levelKg` by exactly 1,000 (plus/minus that night's generation).
- Negative regression: zero-generation double application never produces a negative level or negative delta.

## F-04 [Medium] Winter/setback rules are caller-overridable risk prices

- Evidence: `manure.ts:397-540` never blocks; `manureWinterSpreadAssessment` (`manure-application.ts:239`) honors a caller boolean; `waterClass`/buffer/incorporation flags come from args (`manure.ts:302-362`).
- Fix: require a state-issued variance and derive class/mitigation from field state; echo ignored caller flags.
- Positive regression: a recorded DNR variance lifts the efficacy cut.
- Negative regression: a bare `emergencyDnrVariance:true` is ignored and still records the violation.

## F-09 [Medium] Penalty notices carry no enabling tool

- Evidence: `manureAlerts` (`manure-storage.ts:717-754`) only fill/cured; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` lacks `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_OVERDUE`, `COLLECTION_MISSED`, `SPILL_PENALTY`.
- Fix: add cadence/fine fields to `buildObservation` and map those codes to `manage_manure`/`get_mmp_status`/`collect_waste`.
- Positive regression: overflow observation shows the 18,000¢ fine and `manage_manure action:haul`.
- Negative regression: no overdue alert before the first over-capacity night.

## F-11 [Medium] Documented helpers have no production callers

- Evidence: `manureReconciliation` (`manure-storage.ts:297-316`) no callers; `manureStorageSafe` (`waste-system.ts:266-282`) only re-exported; `mmpCadenceView`/`mmpOverduePenaltyCents` (`manure-storage.ts:773-854`) mutually recursive only.
- Fix: wire reconciliation into status and cadence into observation, or remove the dead implementations.
- Positive regression: status publishes herd/storage/fill and overdue penalty from state.
- Negative regression: a forged last-herd snapshot cannot fabricate fill.

## F-07 [Medium] Registration cost is not capitalized

- Evidence: `manure-storage.ts:261-267` debits `storage`; no manure term in `scoring.ts#navCore:722-743` or haircut table.
- Fix: add a `manureFacility` NAV bucket priced from capacity cost less condition wear.
- Positive regression: registering a lagoon leaves NAV approximately unchanged.
- Negative regression: an unregistered run has a zero facility bucket.

## F-08 [Medium] Haul cap never resets

- Evidence: `manure-storage.ts:439-450` retains `hauls`; `MAX_MANURE_HAULS = 24` at `:55`, `:500-502`.
- Fix: prune/prorate haul records on year boundary.
- Positive regression: season two can haul again after 24 season-one hauls.
- Negative regression: a 25th haul in one season still returns `RECORD_CAP_EXCEEDED`.

## F-12 [Medium] Finished-compost path bypasses gates and hardcodes species

- Evidence: `manure-storage.ts#applyFinishedCompost:664-714` calls `applySoilAmendment` and `calculateManureNutrients({speciesId:'beef_cow_calf',…})` with no `manureSetbackCheck` or winter assessment.
- Fix: carry the windrow's feedstock species and route application through the same gate helper as `apply_manure`.
- Positive regression: compost from dairy feedstock yields the dairy nutrient profile and respects the winter window.
- Negative regression: a setback-breach field cuts efficacy and records a violation on compost application.

## F-16 [Low] No scouting surface for facilities

- Evidence: `scout_field` (`tools/registry/field-work.ts:403`) and `scout_wildlife` (`tools/registry/wildlife.ts:28`) do not read `manureStorage`.
- Fix: add facility fields to scouting or document `manage_manure action:status` as sole read.
- Positive regression: scouting a field near a lagoon reports fill/days-to-full.
- Negative regression: no facility yields empty data, not a fault.

## F-10 [Low] Invariants duplicate caps and skip mass balance

- Evidence: `state/invariants-extra.ts#assertManureStorageState:1067-1099` hardcodes 12/12/24, never checks windrow feedstock against facility level.
- Fix: import the constants and add a bounded reconciliation check.
- Positive regression: legal windrow passes.
- Negative regression: forged oversized windrow fails before persistence.
