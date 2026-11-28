# Findings and fixes — Compost windrow (`compost windrow`)

Ranked by severity. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. All open findings are **source-verified** against the current working tree; no runtime success is claimed. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) and were used only to preserve IDs, not to establish status.

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.

## Open findings (6)

### Medium

#### M-02 — MMP filing invariant can reject a storage-driven filing with no catalog facility instances

`fileManureManagementPlan` (`src/farmbench/tools/registry/compliance.ts:169-172`) persists `facilityInstanceIds: status.facilities.map(...)`, which is empty when `compliance.manureFacilities` is an empty seam and no housing carries a `facilityId`. `manure-invariants.ts#assertManureManagementPlanState:204-207` requires `animalUnitCapacity > 500` **and** `facilityInstanceIds.length > 0`. Capacity can exceed 500 from `manureStorageAnimalUnits(state)` alone (`manure-management.ts:43-54,139-141`), so the following `assertStateInvariants` throws. Conditional: the standard opening config supplies two facilities (`STARTING_FACILITIES_BY_CONFIG`, `:88-98`), so this is not claimed as a default-run failure.

**Fix:** Derive `facilityInstanceIds` from the same AU authority (add a synthetic storage row such as `storage:<facilityId>` when capacity comes only from `manureStorageAnimalUnits`), or relax the invariant when storage AU is the sole contributor.

**Positive regression:** A storage-only filing with >500 storage AU passes the invariant on the next tick.

**Negative regression:** A sub-500 AU filing is still rejected with `PRECONDITION_FAILED` and posts no ledger entry.

#### M-03 — Facility condition never decays; NAV carries full registration cost indefinitely

`ManureFacilityRecord.conditionPct` is written only at registration (`manure-storage.ts:337`); no Night pass updates it. `structuresWearNight` in `finance/household-night.ts` touches `state.structures` only, not `extendedSystems.manureStorage.facilities`. The no-wear policy is undocumented in `lat.md/environmental-systems.md`, so NAV basis is an implicit constant.

**Fix:** Add a bounded condition decay for `manureStorage.facilities` in a Night pass, or document the no-wear policy and lock the NAV basis explicitly in `lat.md/environmental-systems.md`.

**Positive regression:** Registration leaves NAV neutral at condition 100 and the first tick passes invariants.

**Negative regression:** After simulated wear the NAV basis falls with condition and never below zero.

#### M-04 — No scouting/status surface beyond `manage_manure action:status`

A source search of `tools/registry/` finds no `scout*` tool reading `extendedSystems.manureStorage`. The only facility read is `manage_manure action:status` (`tools/registry/manure-storage.ts:70-103`, which publishes `daysToFull` and alert ids). Ag alerts do surface via `observe-views.ts:2938` (`...manureAlerts(state)`), so the gap is the field-scout path, not observation as a whole.

**Fix:** Add facility fill/days-to-full to `scout_field`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.

**Positive regression:** Scouting a field next to a near-full facility reports fill and the `manage_manure` next tool.

**Negative regression:** A field with no facility yields empty facility data rather than a fault.

#### M-07 — Compost turn/cure labour is recorded but never charged or capacity-gated

`turnCompost` records `labourHours += COMPOST_TURN_LABOUR_HOURS = 1.5` (`manure-storage.ts:749-792`) and `advanceManureStorageNight` adds `COMPOST_CURE_LABOUR_HOURS = 2` on cure (`:520-535`), but the `manage_manure` handler (`tools/registry/manure-storage.ts:167-177`) neither gates owner hours nor posts a labour debit — unlike perennial actions, which run `perennialCapacityGate` (`tools/registry/perennial-blocks.ts:42-64`).

**Fix:** Add an owner-hour gate and a `labour` debit to the `pile`/`turn` actions in `tools/registry/manure-storage.ts`, mirroring `chargePerennialHours`.

**Positive regression:** Three turns inside the 7-day interval charge 4.5 owner hours and post one debit each.

**Negative regression:** A sixth daily compost action returns `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` and no mutation.

### Low

#### M-05 — Storage invariant hardcodes facility/windrow/haul caps

`invariants-extra.ts#assertManureStorageState:1132-1137` uses literal `12`, `12`, `24` instead of `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` (`manure-storage.ts:101-103`), and does not reconcile windrow feedstock against facility level.

**Fix:** Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.

**Positive regression:** A legal facility/windrow set passes the invariant on the next tick.

**Negative regression:** A forged oversized windrow is rejected before persistence.

#### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct

`MANURE_STORAGE_KINDS` (`manure-storage.ts:84-88`) is the only facility pricing/capacity authority (compost windrow) with 8,000 (parent facility kind)c overflow fine and parent kind ratec/kg capacity. `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) is keyed only by four species profiles (swine_liquid_pit, beef_solid_feedlot, dairy_liquid_slurry, poultry_dry_litter); `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552-604`) has 11 duty kinds and `manure_storage`, not compost windrow. The prompt clause that all three tables load compost windrow is one-third accurate.

**Fix:** In audit prompts and facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for compost windrow, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.

**Positive regression:** An agent queries `manage_manure action:status` for facility state rather than a nonexistent profile band.

**Negative regression:** A caller-supplied nutrient value is ignored by `apply_manure` (`tools/registry/manure.ts:180-195`), which scales state-derived soil nutrients only.

## Now fixed since the 2026-11-27 artifacts

### M-01 — Construction-review penalty had no mapped enabling tool at observation time (was High; **NOW FIXED**)

Prior report: `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:650-697`) emits `CONSTRUCTION_REVIEW_OVERDUE` / `CONSTRUCTION_REVIEW_REQUIRED` at `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000`, but `NOTICE_TOOL_BY_CODE` mapped only overflow/MMP/collection/spill/notice/fine/waste codes, so the dated notice disclosed the 25,000c fine without the next tool.

**Current source:** No code fix needed: current `src/farmbench/engine/observe-alerts.ts:2309-2310` maps both `CONSTRUCTION_REVIEW_OVERDUE` and `CONSTRUCTION_REVIEW_REQUIRED` to `file_report`, and `noticeEnablingTool` validates the reference against the registered name set (`:2318-2324`).

**Positive regression (now expected):** At ≥1,000 filed AU with no review, observation exposes the fine plus `file_report`.

**Negative regression (still expected):** Below 1,000 AU no review notice appears; a second night never double-posts the fine.

### M-08 — Finished-compost winter gate used the calendar-only rule (was High; **NOW FIXED**)

Prior report: `applyFinishedCompost` used only `isWithinProvisionalWinterManureBan(clock.day)`, ignoring the calibrated CFO/frozen-ground assessment and state-issued DNR variance.

**Current source:** No code fix needed: current `manure-storage.ts:853-873` derives `manureProfileIdForSpecies`, `manureVarianceActive(state, clock.yearIndex)` and `manureWinterSpreadAssessment` with live weather, applying the efficacy cut only when `winterProhibited && !varianceActive`.

**Positive regression (now expected):** A frozen-ground December spread cuts efficacy 0.5 and records a `manure_window` violation unless a state-issued variance is stamped for the year.

**Negative regression (still expected):** A caller-supplied `emergencyDnrVariance: true` without a state record does not lift the ban.

## Resolution note on the scope-guardrail premise

`waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` were previously described as having no production callers. **Resolved:** both are live in `advanceManureStorageNight`, `daysToFull`, `manureAlerts`, `tools/registry/manure-storage.ts#status` and `tools/registry/manure.ts`. They are no longer reported as dead helpers.
