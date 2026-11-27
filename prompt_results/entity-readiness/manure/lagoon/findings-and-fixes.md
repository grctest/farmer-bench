# Findings and fixes — Manure lagoon (`lagoon`)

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
`MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) keys only swine_liquid_pit, beef_solid_feedlot, dairy_liquid_slurry, poultry_dry_litter; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552-604`) keys 11 duties and has `manure_storage`, not `lagoon`. The prompt clause "MANURE_STORAGE_KINDS/WASTE_DUTY_REGULATIONS/MANURE_PROFILE_BANDS load lagoon" is one-third accurate (**source-verified**).
**Fix:** in the audit prompt and any facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for this entity and `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` as separate species/duty tables.
**Positive regression:** an agent queries `manage_manure action:status` for facility state, not a nonexistent profile band.
**Negative regression:** a caller-supplied nutrient value is ignored by `apply_manure` (`registry/manure.ts:400-417`).
