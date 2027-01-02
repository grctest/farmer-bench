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

# Implementation status (2027-01-02)

All 14 findings are implemented and verified. Some were already fixed in the
shared tree by earlier remediation passes; this pass verified them and added
the missing pieces and a dedicated regression suite
(`tests/unit/entity-readiness/manure-lagoon.test.ts`, 16 tests, all pass).

## Per-finding status

| ID | Severity | Status | Files / symbols | Test / probe evidence |
|---|---|---|---|---|
| LAG-01 | High | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` — `dispose` now rejects with `PRECONDITION_FAILED` naming `windrowIds` and `enablingArgs` when a compost windrow still references the facility; overflow-mark cleanup was already present | `manure-lagoon.test.ts` "LAG-01: disposing a lagoon with windrows or overflow marks" (refuse → apply → dispose OK, invariants pass); `v6-manure-nutrient-plan-farmer.test.ts` F-05 |
| LAG-02 | High | Implemented and verified | Already live in tree: `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` → `sweepUnfiledMmpInitial` (`MMP_INITIAL_FILING_DEADLINE_DAY = 90`, `MMP_INITIAL_FILING_OVERDUE`, `mmp_initial_penalized:<year>` marker) | `manure-lagoon.test.ts` "LAG-02" (one dated penalty, second sweep no double charge); `v6-manure-nutrient-plan-farmer.test.ts` F-04 |
| LAG-03 | Medium | Implemented and verified | `src/farmbench/engine/scenario.ts#StartingStateOptions.manureManagementPlan` seeds a prior-year plan; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState` admits year index -1 (initial filing, covered year, last-fee-paid) and skips the tick cross-check for seeded prior-year dates | `manure-lagoon.test.ts` "LAG-03" (annual fee due year 0, 10 % late penalty once, second sweep stable) |
| LAG-04 | Medium | Implemented and verified | `src/farmbench/engine/manure-management.ts#manureManagementStatus` appends registered storage facilities (`manure-storage:<id>`, `contributingAu`, `storageKind`, `capacityKg`) to `facilities`; observation `storage[]` already publishes the same rows | `manure-lagoon.test.ts` "LAG-04" |
| LAG-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure.ts#hasManureSpreader`, `applyManure` gate (`INSUFFICIENT_CAPACITY`, `enablingTool: buy_machine`); `MANURE_SPREAD_COST_CENTS_PER_ACRE` posted to the ledger (`storage`/`cash`), `spreadCostCents` and `applicationRules.spreader` returned; `laborMachineryAndSpreadingCost` now `modeled_spread_cost` | `manure-lagoon.test.ts` "LAG-05" (negative: no spreader rejected, no cash change; positive: spreader debits spread cost) |
| LAG-06 | Medium | Implemented and verified | Already live in tree: `applyFinishedCompost` refuses an idempotent same-day repeat (`PRECONDITION_FAILED`) before adding nutrients, leaving soil and the windrow untouched | `manure-lagoon.test.ts` "LAG-06" |
| LAG-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure.ts#applyManure`: available mass is `max(herd pool, storage level)`, the pool draw may be partial, and the storage shortfall is drawn from the facilities; `manureSource` reported | `manure-lagoon.test.ts` "LAG-07" (level 5000→4000, appliedKg 1000, over-request `INSUFFICIENT_INVENTORY`) |
| LAG-08 | Low | Implemented and verified | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`: `facility_id`, `windrow_id`, `capacity_kg`, `feedstock_kg`, `distance_km` mirror to camelCase (closed schema expands through the same table) | `manure-lagoon.test.ts` "LAG-08 / LAG-10" (snake_case register accepted, `status` shows facility) |
| LAG-09 | Low | Implemented and verified | Already live in tree: `manage_manure action=repair` + `src/farmbench/engine/manure-storage.ts#repairManureFacility` (cost = missing-percent × registration basis, `INSUFFICIENT_FUNDS` when cash short, `ALREADY_CONTAINED` at 100 %) | `manure-lagoon.test.ts` "LAG-09" |
| LAG-10 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` adds `apply_manure` with groups `fieldId/field_id`, `herdId/herd_id`, `manureKg/manure_kg`, `applicationMethod/application_method` | `manure-lagoon.test.ts` "LAG-08 / LAG-10" (empty call → boundary `VALIDATION_ERROR`) |
| LAG-11 | Low | Implemented and verified | `src/farmbench/engine/waste-system.ts#defaultWasteDutyForState` (uncontained spill → `spill_cleanup`, ≥90 % store → `manure_storage`, else `container_return`); `advanceWasteNightTick` posts one bounded duty charge per missed due event; `operations.ts#get_waste_status` publishes `defaultDuty` + `dutyRegulations`; `collect_waste` derives its default duty from state | `manure-lagoon.test.ts` "LAG-11" (full lagoon defaults to `manure_storage`, 8,000¢; missed pickup fined once; status catalogue; collect_waste charges 8,000¢) |
| LAG-12 | Low | Implemented and verified | Already live in tree: `src/farmbench/engine/calibrated-livestock.ts#ENGINE_SPECIES_TO_CALIBRATED` maps `feedlot → beef_feedlot`; `dailyManureKg` reads the calibrated baseline | `manure-lagoon.test.ts` "LAG-12" (100 feedlot head → 2,000 kg/day) |
| LAG-13 | Low | Implemented and verified | `src/farmbench/engine/manure-management.ts#mmpConstructionPermitRequired` reads the single `CONSTRUCTION_REVIEW_AU_THRESHOLD`; `mmpOverduePenaltyCents` delegates to `mmpCadenceView` and is exercised by `tests/unit/w3-land-water.test.ts` | `manure-lagoon.test.ts` "LAG-13" |
| LAG-14 | Low | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` `register` forwards `costCents`; `status.facilities[]` adds `overflowFineCents` (and `conditionPct` was already present) | `manure-lagoon.test.ts` "LAG-14" (25,000 kg lagoon → 20,000¢ receipt, 18,000¢ fine, condition 100) |

## Intentional behavior changes

- `apply_manure` now requires an owned, serviceable `fertilize`-capable
  spreader (catalog present). Without one it returns `INSUFFICIENT_CAPACITY`
  with `enablingTool: 'buy_machine'` and leaves state unchanged. Catalog-less
  direct callers still pass (fail-open).
- `apply_manure` now debits a spreading cost (`acres × 500¢`, `storage`/`cash`)
  and returns `spreadCostCents`; `laborMachineryAndSpreadingCost` changes from
  `'not_modeled'` to `'modeled_spread_cost'`.
- `apply_manure` now honors the legacy `acres` argument through
  `numericFallback(input['acres'], field.acres)` (the zone refactor had dropped
  it, making the request always cover the whole field).
- A missed waste pickup now posts one bounded duty charge per missed due event
  (the state-derived duty) in addition to the `COLLECTION_MISSED` notice.
- `buildStartingState` accepts `manureManagementPlan` to seed a prior-year
  (crop-year -1) plan; the plan invariant accepts prior-year dates and a
  `lastAnnualFeePaidYearIndex` of -1.

## Known shared-tree / test-fixture failures (not regressions from these fixes)

- `tests/unit/manure-fixes-gates.test.ts` and
  `tests/unit/manure-variance-runoff-dedupe.test.ts` fail on an existing
  livestock invariant (`herd H-DAIRY exceeds species housing cap (100 > 40)`
  because the fixtures omit a `housingId`); the invariant is already in HEAD.
- `tests/unit/engine/manure-water-setbacks.test.ts` and two
  `nutrients-manure-irrigation.test.ts` manure tests fail with
  `state clock tick/day/phase dimensions disagree` because fixtures set
  `clock.day` without recomputing ticks.
- `tests/unit/runner/manure-application.test.ts` "rejects unsupported species"
  now sees `OK` for `sheep` because a concurrent worker added a sheep manure
  profile mapping; the test expectation is stale relative to that mapping.

## Golden / reference artifacts

No golden/reference artifact was regenerated. Response-shape additions
(`costCents`, `overflowFineCents`, `spreadCostCents`, `manureSource`,
`defaultDuty`, `dutyRegulations`) and the new spread cost may shift stored
observation/API snapshots; left stale per instructions.
