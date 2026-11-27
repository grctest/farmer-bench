# Findings and fixes — Compost windrow (`compost`)

Ranked by severity. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. All findings are **source-verified** against current `src/`; no runtime success is claimed. Prior reports in this folder are **committed-artifact** (dated) and were used only to preserve IDs, not to establish status.

## High

### M-01 — Construction-review penalty has no mapped enabling tool at observation time
`sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:650-697`) emits `CONSTRUCTION_REVIEW_OVERDUE` with a 25,000¢ fine (`CONSTRUCTION_REVIEW_PENALTY_CENTS`, `:506`), but `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2301-2306` maps only `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`, `COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE`, `WASTE_INSPECTION`. The dated notice therefore discloses the fine but not the next tool; `mmpCadenceView` does publish a separate `file_report` alert, so the gap is partial.
**Fix:** add `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts`, mapping to `file_report` (or add an `enablingTool` at emission in `compliance.ts#sweepMmpDeadlines`).
**Positive regression:** at ≥1,000 filed AU with no review, observation shows the dated fine plus `file_report`.
**Negative regression:** below 1,000 AU no review notice or enabling tool appears; a second night never double-posts the fine.

## Medium

### M-02 — MMP filing invariant can reject a lagoon-driven filing with no catalog facility instances
`fileManureManagementPlan` (`src/farmbench/tools/registry/compliance.ts:169-172`) writes `facilityInstanceIds: status.facilities.map(...)`, which is empty when `compliance.manureFacilities` is an empty seam and no housing carries a `facilityId`. `manure-invariants.ts#assertManureManagementPlanState:203-215` requires `filing.facilityInstanceIds.length > 0` and `animalUnitCapacity > 500`; `animalUnitCapacity` can exceed 500 from `manureStorageAnimalUnits(state)` alone (`manure-management.ts:139-141`). The next `assertStateInvariants` then throws (source-verified conditional; the standard scenario supplies two starting facilities, so this is not claimed as a default-run failure).
**Fix:** derive facilityInstanceIds from the same AU authority (include a synthetic `lagoon:<id>` row for storage-only capacity) or relax the invariant when storage AU is the sole contributor.
**Positive regression:** a storage-only filing with >500 storage AU passes the invariant on the next tick.
**Negative regression:** a sub-500 AU filing is still rejected with `PREREQUISITE` and no ledger posting.

### M-03 — Facility condition never decays; NAV carries full registration cost indefinitely
`assertManureStorageState` and the Night sweep never write `facility.conditionPct`; `structuresWearNight` (`finance/household-night.ts`) only touches `state.structures`. `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) will therefore carry `cost × 100/100` for the whole horizon.
**Fix:** add a bounded condition decay for `manureStorage.facilities` in a Night pass, or document the no-wear policy and lock the NAV basis explicitly.
**Positive regression:** registration leaves NAV neutral at condition 100.
**Negative regression:** after simulated wear, NAV basis falls with condition and never below zero.

### M-04 — No scouting/status surface beyond `manage_manure action:status`
No `scout*` tool reads `extendedSystems.manureStorage` (source-verified by search of `tools/`). The only facility read is `manage_manure action:status` (`registry/manure-storage.ts:70-103`).
**Fix:** add facility fill/days-to-full to `scout_field` or document `manage_manure action:status` as the sole read in `lat.md/environmental-systems.md`.
**Positive regression:** scouting a field near a full lagoon reports fill and the `manage_manure` next tool.
**Negative regression:** a field with no facility yields empty data, not a fault.

## Low

### M-05 — Invariant hardcodes facility/windrow/haul caps
`invariants-extra.ts#assertManureStorageState:1132-1137` uses literal `12`, `12`, `24` instead of `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`, and does not reconcile windrow feedstock against facility level.
**Fix:** import and use the named constants; add a bounded mass-reconciliation check.
**Positive regression:** a legal facility/windrow set passes.
**Negative regression:** a forged oversized windrow is rejected before persistence.

### M-06 — Prompt/document identity premise is stale
The prompt identity claim that `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` "load compost windrow" is false: none of the three tables has that key (**source-verified**; stale/absent symbols recorded as findings).
**Fix:** in the audit prompt and any facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for this entity and `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` as separate species/duty tables.
**Positive regression:** an agent queries `manage_manure action:status` for facility state, not a nonexistent profile band.
**Negative regression:** a caller-supplied nutrient value is ignored by `apply_manure` (`registry/manure.ts:400-417`).


## Additional finding (Medium)

### M-07 — Compost turn/cure labour is recorded but never charged or capacity-gated
`COMPOST_TURN_LABOUR_HOURS = 1.5` and `COMPOST_CURE_LABOUR_HOURS = 2` (`manure-storage.ts:92-94`) are accumulated into `windrow.labourHours` (`:768-772`, `:524-528`), but `buildCompostPile`/`turnCompost` return `costCents: 0` and no owner-hour gate analogous to `perennialCapacityGate` exists. The advertised labour is an observation field, not an economic or scheduler constraint.
**Fix:** route `buildCompostPile`/`turnCompost` through the shared owner-hour cap and post a labour cost once per action, or relabel `labourHours` as advisory in `lat.md/environmental-systems.md`.
**Positive regression:** a turn charges 1.5 owner hours and debits labour once when the wellbeing seam is present.
**Negative regression:** a negative test with hours over the cap returns `OWNER_HOURS_EXCEEDED` with no windrow mutation.

## Additional finding (Low)

### M-08 — Finished-compost winter gate uses the calendar-only rule
`applyFinishedCompost` (`manure-storage.ts:847`) calls `isWithinProvisionalWinterManureBan(clock.day)` rather than `manureWinterSpreadAssessment` with a state-issued variance, so a regulator variance cannot lift the 0.5 efficacy cut for compost even though `apply_manure` honours it (`tools/registry/manure.ts:461-481`).
**Fix:** derive the calibrated assessment from the windrow's liquid/solid basis and `manureVarianceActive(state, yearIndex)` in `applyFinishedCompost`.
**Positive regression:** a recorded DNR variance lifts the compost efficacy cut.
**Negative regression:** a bare caller boolean (if added) is ignored.
