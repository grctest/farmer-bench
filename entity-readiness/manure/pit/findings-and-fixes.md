# Findings and fixes — manure pit

All findings source-verified against current `src/farmbench`; fixes are proposals only. No file outside `entity-readiness/` was modified.

## F-02 [Critical] Manure lot sale pays cash twice

- Evidence: `engine/manure-storage.ts#haulManure:525-567` posts revenue into cash via `#pay:142-188` and mints a lot valued at that revenue; `tools/registry/manure.ts#sellBulkLot:104-116` posts a second `cash` debit / `other_income` credit and only reduces `lot.valueCents` without a cost-basis posting.
- Fix: in `sellBulkLot`, debit the inventory value account for `valueRemoved` (or mark the lot as already-settled and refuse resale by returning `ALREADY_SETTLED`), and post only the incremental margin; add a `saleSettled` flag to `ManureHaulRecord` consumed by the sale guard.
- Positive regression: `manage_manure action:sell kg:1000` then `sell_bulk_lot` once yields exactly one net cash credit and zero remaining saleable lot.
- Negative regression: a second `sell_bulk_lot` on the same lot returns `ALREADY_SETTLED` (registered code) and cash is unchanged.

## F-01 [High] Pit registration does not feed MMP or construction review

- Evidence: `engine/manure-storage.ts#registerManureFacility:233-280` writes only `extendedSystems.manureStorage`; `engine/manure-management.ts#manureManagementStatus:73-114` derives AU solely from `compliance.manureFacilities` (or `STARTING_FACILITIES_BY_CONFIG`) and `housings`; grep confirms no `manureStorage` read in `manure-management.ts`.
- Fix: include `MANURE_STORAGE_KINDS` facility design capacity in `effectiveAnimalUnits` (with an explicit conversion from kg to AU) or add a registered `manureStorage`-derived facility instance in `registerManureFacility`; keep `MMP_ANIMAL_UNIT_THRESHOLD` and `CONSTRUCTION_REVIEW_AU_THRESHOLD` fed from that single authority.
- Positive regression: registering a pit whose design capacity exceeds 500 AU flips `get_mmp_status` to `mmp_required` and quotes 25,000¢ initial fee.
- Negative regression: below the threshold, status remains `safo_exempt` and `file_report report_type:mmp` returns `PREREQUISITE` with `get_mmp_status`.

## F-03 [High] Direct application double-debits facility mass

- Evidence: `tools/registry/manure.ts#applyManure:612` calls `drawManureFromStorage(flagged, manureKg)` synchronously; `engine/manure-storage.ts#appliedTodayKg:346-359` re-reads the same `manureApplicationRecords` and `advanceManureStorageNight:377` subtracts it again; `generation` at `:371-376` is also reduced by the herd decrease.
- Fix: make one authority own the drawdown — either remove `drawManureFromStorage` from the handler and keep only the Night `appliedTodayKg` debit, or stop `appliedTodayKg` from re-debiting applications already drawn synchronously (e.g. stamp a `storageDrawn` flag on the record).
- Positive regression: applying 1,000 kg from a herd with a facility reduces total `levelKg` by exactly 1,000 kg (subject to the day's generation).
- Negative regression: with zero generation, applying 1,000 kg twice cannot drive `levelKg` below zero or produce a negative delta.

## F-04 [Medium] Winter/setback gates are advisory and caller-overridable

- Evidence: `tools/registry/manure.ts:397-540` never blocks; `manureWinterSpreadAssessment` (`manure-application.ts:239`) sets `prohibited: !emergencyVariance && reasons.length>0`; `emergencyDnrVariance`, `waterClass`, `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` come only from tool args (`manure.ts:302-362`).
- Fix: persist an `emergencyVariance` record issued by a regulator tool and require it instead of a boolean arg; derive `waterClass` and mitigation from field/state rather than caller input; echo these args in `ignoredArgs` until then.
- Positive regression: a state-issued variance removes the efficacy cut; a real high-quality-water field enforces the 200 ft (60.96 m) setback.
- Negative regression: `emergencyDnrVariance:true` without a state record is ignored and returns `ignoredArgs`, leaving the efficacy cut and violation intact.

## F-09 [Medium] Manure penalties are not actionable in observation

- Evidence: `engine/manure-storage.ts#manureAlerts:717-754` emits only fill/cured alerts; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` has no entries for `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_OVERDUE`, `COLLECTION_MISSED` or `SPILL_PENALTY`.
- Fix: add `MMPCadenceView` and per-facility fine/due fields to `buildObservation` and map the five notice codes to `manage_manure`, `get_mmp_status`, `collect_waste` and `get_waste_status` in `NOTICE_TOOL_BY_CODE`.
- Positive regression: after an overflow night the agent sees the fine, capacity and `manage_manure action:haul` as enabling tool.
- Negative regression: before any overflow, no false overdue/fine alert appears.

## F-11 [Medium] Documented reconciliation/safety/cadence helpers have no callers

- Evidence: `manureReconciliation` (`manure-storage.ts:297-316`) has no callers; `manureStorageSafe` (`waste-system.ts:266-282`) is only re-exported at `public/engine.ts:622`; `mmpCadenceView`/`mmpOverduePenaltyCents` (`manure-storage.ts:773-854`) call only each other.
- Fix: call `manureReconciliation` from `manage_manure action:status` and `mmpCadenceView` from `buildObservation`; wire `manureStorageSafe` into the spring-spread gate or delete its implementation note.
- Positive regression: status publishes `herdKg`, `storageKg`, `fillKg` and `overduePenaltyCents` from state.
- Negative regression: a forged `manureStorageLastHerdKg` cannot create a positive `fillKg` without a real herd increase.

## F-07 [Medium] Facility cost is expensed, not capitalized in NAV

- Evidence: `manure-storage.ts#registerManureFacility:261-267` debits `storage`; `engine/scoring.ts#navCore:722-743` and `FORCED_LIQUIDATION_HAIRCUTS:751-779` contain no manure/waste bucket (grep of `scoring.ts` for `manure|waste|compost|lagoon|stockpile|pit` is empty).
- Fix: add a `manureFacility` bucket priced from `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY × capacityKg` less age/condition wear, included in `collectRawSums` and both haircut tables.
- Positive regression: registering a 100,000 kg pit leaves NAV unchanged apart from a small condition adjustment.
- Negative regression: an unregistered run has a zero facility bucket.

## F-08 [Medium] Haul and facility record caps never reset across years

- Evidence: `manure-storage.ts#advanceManureStorageNight:439-443` retains `hauls: current.hauls`; `MAX_MANURE_HAULS = 24` at `:55` and `haulManure:500-502` blocks permanently after 24 records.
- Fix: prune or roll haul records on the crop-year boundary (e.g. keep current-year `yearIndex` only), or make the cap per-year.
- Positive regression: a second season can haul again after the first season used 24 records.
- Negative regression: a single season still refuses a 25th haul with `RECORD_CAP_EXCEEDED`.

## F-16 [Low] Scouting exposes no pit state

- Evidence: `scout_field` (`tools/registry/field-work.ts:403`) and `scout_wildlife` (`tools/registry/wildlife.ts:28`) do not read `manureStorage`; only `manage_manure action:status` does (`manure-storage.ts:69-97`).
- Fix: add facility fill/fines to `scout_field` data or document `manage_manure action:status` as the sole facility read in the tool description.
- Positive regression: scouting a field near a pit reports its fill and days-to-full.
- Negative regression: a run with no facility returns empty facility data, not a harness fault.

## F-10 [Low] Invariant caps are duplicated literals and skip mass balance

- Evidence: `state/invariants-extra.ts#assertManureStorageState:1067-1099` hardcodes 12/12/24 and checks windrow `facilityId` but not `windrow.feedstockKg ≤ facility.levelKg` or total mass.
- Fix: import `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` and add a bounded mass reconciliation check.
- Positive regression: a legal state with a windrow smaller than its facility level passes.
- Negative regression: a forged windrow with feedstock larger than the facility's level fails before persistence.

## F-17 [Low] Status generation estimator disagrees with Night fill

- Evidence: `tools/registry/manure-storage.ts:74` publishes `dailyManureKg(state)` while `advanceManureStorageNight:371-377` uses `herdManureKg − manureStorageLastHerdKg`.
- Fix: publish both estimators with labels or switch status to the delta-based figure used by the Night pass.
- Positive regression: with no applications, status and Night fill agree within rounding.
- Negative regression: after an application, the status tool discloses why the fill delta is smaller.
