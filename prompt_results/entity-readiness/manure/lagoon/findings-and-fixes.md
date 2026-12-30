# Findings and fixes — manure lagoon (`lagoon`)

Re-derived from current source on 2026-12-29. Evidence classes: `source-verified` unless stated. No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) · **Low** (localized schema/document/helper drift).

## Critical

None found. The mass ledger, sale-settled lot, storage-drawn record and penalty markers block double credit/mint in the audited paths.

## High

### LAG-01 — `manage_manure action=dispose` is rejected by invariants once windrows or overflow marks exist

- **Evidence:** `source-verified`. `dispose` (`src/farmbench/tools/registry/manure-storage.ts:345`) removes the facility from `manureStorage.facilities` but leaves `extendedSystems.manureOverflowMarks` and any `windrows[].facilityId` pointing at it. `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts:1500`) requires overflow marks to name live facilities (`:1543`) and windrows' `facilityId` to be live (`:1579`). The dispatcher runs `assertStateInvariants` after every mutation (`src/farmbench/runner/dispatcher.ts:1660`) and returns `VALIDATION_ERROR` / `reason: INVARIANT_VIOLATION` without committing.
- **Repro:** (a) register a lagoon, build a compost windrow from its full content (facility level becomes 0), then `action=dispose` → permanent rejection. (b) let the lagoon overflow (mark set), haul to 0, then `action=dispose` in the same crop day (before the next Night clears the mark at ≤ 90 % fill) → rejected.
- **Fix:** in the `dispose` branch, reject with `PRECONDITION_FAILED` and `enablingTool: 'manage_manure action=apply'` / `turn` when any windrow references the facility; when the facility is removed, also filter its id out of `extendedSystems.manureOverflowMarks`. Alternatively make `assertManureStorageState` ignore stale marks — but explicit cleanup in the writer keeps the invariant strict.
- **Positive regression:** build a windrow, apply it (windrow gone), then dispose the empty lagoon → `OK`, facility removed, no overflow mark, invariants pass.
- **Negative regression:** build a windrow and immediately call dispose → `PRECONDITION_FAILED` naming the windrow, state unchanged. Overflow → haul to 0 → dispose in the same day → `OK` and `massLedger` still conserved.

### LAG-02 — A required initial MMP filing has no deadline and no penalty

- **Evidence:** `source-verified`. `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:686`) returns immediately when `plan.initialFiledAt === undefined`; no other path posts a deadline, fine or notice for an unfiled required plan. A >500 AU lagoon (≥ 12,500 kg) can remain unfiled for the entire season at zero cost; `get_mmp_status` only reports `initialFilingStatus: 'required_not_filed'`.
- **Fix:** publish an initial-filing due day (a named constant such as `MMP_INITIAL_FILING_DUE_DAYS`) in `manureManagementStatus` / `complianceRequirements`, and make the Night sweep evaluate applicability from catalog-derived state (or a persisted "over threshold since" stamp) so an unfiled required plan posts a dated `MMP_INITIAL_FILING_LATE` penalty via `postLedgerEntry` with `enablingTool: 'file_report'` and a marker for once-only posting.
- **Positive regression:** register a 25,000 kg lagoon, advance past the due day without filing → exactly one dated penalty and a `file_report`-mapped notice; a subsequent Night does not double-charge.
- **Negative regression:** file `report_type=mmp` before the due day → no penalty ever posts; the $500 initial+construction fee posts once.

## Medium

### LAG-03 — Annual MMP fee cadence is unreachable inside one 365-day season

- **Evidence:** `source-verified`. `mmpCadenceWindow` (`src/farmbench/engine/manure-management.ts:98`) starts `dueYears` at `filedAt.yearIndex + 1`. In a year-0 run the initial filing is in year 0, so `manureManagementAnnualFeeDueYears` and `mmpCadenceView` return no due year; `sweepMmpDeadlines` therefore cannot post the 10 % late penalty in the scored horizon.
- **Fix:** allow a seeded scenario to carry a prior-year `manureManagementPlan` (and relax `assertManureManagementPlanState` to accept a seeded `initialFiledAt.yearIndex === -1`), or add a published first-anniversary hook so an in-horizon annual fee is reachable; otherwise label the first-year cadence out of scope in `get_mmp_status.annualUpdateEnforcement`.
- **Positive regression:** seed a plan filed in the prior year with an anniversary inside the horizon; assert `annualFeeDueYearIndices` includes year 0 and a missed update posts the 10 % penalty once.
- **Negative regression:** file the annual update on/before the anniversary → no penalty, `lastAnnualFeePaidYearIndex` advances.

### LAG-04 — `get_mmp_status.facilities` omits registered storage facilities

- **Evidence:** `source-verified`. `manureManagementStatus` (`src/farmbench/engine/manure-management.ts:204`) adds `manureStorageAnimalUnits(state)` to `animalUnitCapacity`, but `facilities` is built from catalog `manureFacilities` and `housings` only. A 25,000 kg lagoon raises `effectiveAnimalUnits` to 1,000 while `facilities` is empty.
- **Fix:** append the registered `extendedSystems.manureStorage.facilities` rows (id/kind/capacityKg/contributingAu) to the returned `facilities` array (or a sibling `storageFacilities`), and surface the same rows in `manureReadinessObservation`.
- **Positive regression:** register a 25,000 kg lagoon → `get_mmp_status.facilities` includes it with `contributingAu: 1000`.
- **Negative regression:** with no storage seam, `facilities` contains only catalog entries.

### LAG-05 — Land application has no spread work order and no spreader-capacity gate

- **Evidence:** `source-verified`. `apply_manure` (`src/farmbench/tools/registry/manure.ts`) mutates field soil synchronously with no machine/implement binding and no work order; its result states `laborMachineryAndSpreadingCost: 'not_modeled'`. The prompt's "insufficient spreader capacity" failure mode has no code path.
- **Fix:** either create a spread work order through the scheduler binding a spreader (like lime/fertilizer orders), or add a state-derived spreader check to `apply_manure` (reject with `PREREQUISITE`/`CAPACITY_EXCEEDED` naming `buy_machine`/`configure_machine`) and post a spreading cost via `postLedgerEntry`; publish the result in `applicationRules`.
- **Positive regression:** with a bound spreader and capacity, a manure application succeeds and debits the spread cost.
- **Negative regression:** without a spreader, the call is rejected with an enabling tool and no soil/cash change.

### LAG-06 — A second cured windrow applied to one field on one day bypasses the amendment charge

- **Evidence:** `source-verified`. `applySoilAmendment` returns `{ ok: true, state unchanged, costCents: 0 }` for a same-day same-amendment record (`src/farmbench/engine/soil-amendments.ts`). `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:979`) ignores that signal and proceeds to add the second windrow's N/P/K and consume the windrow.
- **Fix:** make `applySoilAmendment` return an `applied: boolean` (or compare `applied.state !== state`), and have `applyFinishedCompost` return `ALREADY_APPLIED` (or charge a new record) before adding nutrients; keep the windrow unconsumed on refusal.
- **Positive regression:** two cured windrows to different fields on one day each charge; two to the same field on one day → second returns `ALREADY_APPLIED`, cost 0, no soil delta.
- **Negative regression:** applying the same windrow twice → second returns `NOT_FOUND`, state unchanged.

### LAG-07 — Stored lagoon mass cannot be spread through `apply_manure` after the herd pool is empty

- **Evidence:** `source-verified`. `apply_manure` rejects `manureKg > herd.manureKg` (`INSUFFICIENT_INVENTORY`) before the storage draw. When the herd is sold (pool 0) the lagoon can still hold mass but is only reachable via `haulManure` or the compost path (`buildCompostPile` uses `facility.levelKg` as authority).
- **Fix:** let `apply_manure` draw from storage when the facility holds the mass (e.g. `available = max(herdKg, facilityLevelKg)` with the record source identified), or expose a documented storage-spread path.
- **Positive regression:** empty the herd pool, keep a full lagoon, `apply_manure` succeeds and reduces `levelKg` and `massLedger.appliedKg` once.
- **Negative regression:** request more than both pool and storage → `INSUFFICIENT_INVENTORY`, no state change.

## Low

### LAG-08 — Closed `manage_manure` schema rejects snake_case aliases the handler reads

- **Evidence:** `source-verified`. `MANURE_ARG_SCHEMA` declares only `facilityId`, `windrowId`, `fieldId`, `capacityKg`, `feedstockKg`, `distanceKm`; `aliasExpandedSchema` only adds aliases present in `TOOL_ARG_ALIASES` (`field_id` is, `facility_id`/`windrow_id`/`capacity_kg`/`feedstock_kg`/`distance_km` are not). The handler reads them via `stringArgAny`/`numberArg`, so `facility_id` returns `VALIDATION_ERROR` at the boundary.
- **Fix:** add the snake_case alias properties to `MANURE_ARG_SCHEMA` and to `TOOL_ARG_ALIASES`, or remove the unused alias reads; add a schema-parity test.
- **Positive regression:** `manage_manure action=register facility_id=X kind=lagoon capacityKg=25000` is accepted.
- **Negative regression:** an undeclared key still returns `VALIDATION_ERROR` at the named path.

### LAG-09 — Facility condition decays with no repair path or operational effect

- **Evidence:** `source-verified`. `structuresWearNight` lowers `conditionPct` by 0.5 on `day % 30 === 0`; `manureFacilityNavValueCents` prices NAV at `cost × condition / 100`. No tool restores condition, and capacity/overflow ignore it.
- **Fix:** add a bounded `repair` action to `manage_manure` (or link to `repair_infrastructure_asset`) priced through `postLedgerEntry`, surfaced in `manureAlerts` with an enabling tool.
- **Positive regression:** repair restores condition toward 100 and debits one bounded cost; never exceeds 100.
- **Negative regression:** at low cash repair returns `INSUFFICIENT_FUNDS` with state unchanged.

### LAG-10 — `apply_manure` declares no required-argument groups

- **Evidence:** `source-verified`. `apply_manure` has no entry in `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts`), while its handler requires `herd_id`, `field_id`, `manure_kg` and `application_method`; an empty call returns `UNKNOWN_FIELD`/`UNKNOWN_ID` instead of a boundary `VALIDATION_ERROR`.
- **Fix:** add `apply_manure` to `REQUIRED_TOOL_ARGS` with groups for `fieldId/field_id`, `herdId/herd_id`, `manureKg/manure_kg`, `applicationMethod/application_method`.
- **Positive regression:** empty `apply_manure` returns `VALIDATION_ERROR` naming the first missing group.
- **Negative regression:** a fully specified call still succeeds.

### LAG-11 — Missed waste collection is notice-only and the waste duty is caller-selected/hidden

- **Evidence:** `source-verified`. `advanceWasteNightTick` emits `COLLECTION_MISSED` and a marker with no ledger fine; the Night `missedDuties` list contains only `spill_cleanup` and `dead_stock`, so `manure_storage` (8,000¢) is charged only when a caller names it or the seeded `wasteInspectionOutcome` samples it. `get_waste_status` publishes no duty list, cost or `WASTE_DUTY_REGULATIONS` entry.
- **Fix:** publish `WASTE_DUTY_REGULATIONS`/`wasteDutyCostCents` in `get_waste_status`; derive a default duty from persisted state (full lagoon → `manure_storage`; uncontained spill → `spill_cleanup`) instead of always `container_return`; add the overdue `manure_storage` duty to the Night missed-duty sample or a bounded once-per-due-event fine.
- **Positive regression:** with a full lagoon, `get_waste_status` lists `manure_storage` and `collect_waste` with no duty charges 8,000¢; a missed pickup posts one dated fine.
- **Negative regression:** clean state still defaults to `container_return`; unknown duty returns `VALIDATION_ERROR` with the allowed list.

### LAG-12 — Feedlot daily-manure estimator maps to the beef-cow baseline

- **Evidence:** `source-verified`. `calibratedSpecies` (`src/farmbench/engine/manure-storage.ts`) maps `layer`/`broiler`/`sheep`/`swine`/`guardian_dog` and falls through to `beef_cow_calf` for `feedlot` (25 kg/head/day) instead of the calibrated `beef_feedlot` (20 kg/head/day).
- **Fix:** `if (speciesId === 'feedlot') return 'beef_feedlot';`
- **Positive regression:** 100 feedlot head → `dailyManureKg` = 2,000 kg.
- **Negative regression:** 100 swine → 150 kg; 100 beef cow-calf → 2,500 kg.

### LAG-13 — Two prompt-named helpers are zero-caller and the live authority is a duplicate constant

- **Evidence:** `source-verified`. `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`src/farmbench/engine/compliance.ts:632`) has no callers in `src/` or tests; the enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` (`manure-management.ts:65`). `mmpOverduePenaltyCents` (`src/farmbench/engine/manure-storage.ts:1356`) has no callers; the live readout is `mmpCadenceView(...).overduePenaltyCents`.
- **Fix:** make `mmpConstructionPermitRequired` read `CONSTRUCTION_REVIEW_AU_THRESHOLD` (single authority) and delete or re-export-annotate `mmpOverduePenaltyCents` as a wrapper; add a policy check for uncalled exported constants.
- **Positive regression:** a test asserts both constants are the same source and that `mmpConstructionPermitRequired(999) === false`, `(1000) === true`.
- **Negative regression:** `mmpCadenceView().overduePenaltyCents` still matches `mmpOverduePenaltyCents`.

### LAG-14 — Tool responses drop the registration receipt and overflow-fine fields

- **Evidence:** `source-verified`. `manage_manure action=register` returns `{ facilityId }` while the engine returns `{ id, costCents }`; `action=status` returns facility `kind/capacityKg/levelKg/fillFraction/freeboardKg/daysToFull` but no `overflowFineCents` or `conditionPct` (those are in `get_observation.manureReadiness`).
- **Fix:** forward `costCents` on registration and add `overflowFineCents` and `conditionPct` to `status.facilities[]`.
- **Positive regression:** register returns the paid cents; status lists `overflowFineCents: 18_000` for a lagoon.
- **Negative regression:** response shape stays additive only, no existing key removed.

## Summary

| ID | Severity | Area | Status in current source |
|---|---|---|---|
| LAG-01 | High | Disposal / invariants | dispose rejected after windrow or stale overflow mark |
| LAG-02 | High | Compliance | unfiled required MMP has no deadline/penalty |
| LAG-03 | Medium | Compliance / horizon | annual fee unreachable in year 0 |
| LAG-04 | Medium | Observation / MMP | lagoon omitted from `get_mmp_status.facilities` |
| LAG-05 | Medium | Application | no spread work order / spreader gate |
| LAG-06 | Medium | Composting | same-day duplicate skips amendment charge |
| LAG-07 | Medium | Land return | stored mass not spreadable after herd pool empty |
| LAG-08 | Low | Schema parity | snake_case aliases rejected |
| LAG-09 | Low | Facility upkeep | condition decays with no repair |
| LAG-10 | Low | Schema | missing required-arg groups |
| LAG-11 | Low | Waste duty | missed pickup notice-only; duty hidden/defaulted |
| LAG-12 | Low | Generation estimator | feedlot mapping |
| LAG-13 | Low | Helper drift | zero-caller constant/helper; duplicate 1,000 AU |
| LAG-14 | Low | Response shape | dropped cost/condition/fine fields |
