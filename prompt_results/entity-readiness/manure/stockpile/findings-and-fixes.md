# Findings and fixes — manure stockpile (`stockpile`)

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/manure-03-manure-stockpile.md`. Evidence class: `source-verified` only. No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) · **Low** (localized schema/document/helper drift).

## Critical

None found. Mass ledger, the `saleSettled` haul lot, the `storageDrawn` application record and the overflow/fine markers prevent double credit or a cash/nutrient mint in the audited paths.

## High

### STK-01 — `manage_manure action=dispose` is rejected by invariants once windrows or overflow marks exist

- **Evidence:** `source-verified`. The `dispose` branch (`src/farmbench/tools/registry/manure-storage.ts:345-387`) removes the facility from `manureStorage.facilities` when `levelKg === 0` but leaves `windrows[].facilityId` and `extendedSystems.manureOverflowMarks` pointing at it. `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts:1549`) requires overflow marks to name live facilities and (`:1579`) windrows' `facilityId` to be live. The dispatcher runs `assertStateInvariants(nextState)` after every mutation (`src/farmbench/runner/dispatcher.ts:1660`) and rejects with `VALIDATION_ERROR` / `reason: INVARIANT_VIOLATION` without committing.
- **Repro:** (a) register a stockpile, `pile` its full content into a windrow (level becomes 0), then `dispose` → permanent rejection. (b) let it overflow (mark set), haul to 0, then `dispose` on the same crop day (before the next Night clears the mark at ≤ 90 % fill) → rejection.
- **Fix:** in the `dispose` branch, first reject with `PRECONDITION_FAILED` and `enablingTool: 'manage_manure'` + `enablingArgs: {action: 'apply'|'haul'}` when any windrow references the facility; when the facility is removed, also filter its id out of `manureOverflowMarks` (or have `assertManureStorageState` ignore stale marks). Explicit cleanup in the writer keeps the invariant strict.
- **Positive regression:** build a windrow, apply it (windrow gone), dispose the now-empty stockpile → `OK`, facility removed, no marks, invariants pass.
- **Negative regression:** build a windrow and immediately dispose → `PRECONDITION_FAILED` naming the windrow, state unchanged; overflow → haul to 0 → dispose same day → `OK` with `massLedger` still conserved.

### STK-02 — A required initial MMP filing has no deadline and no penalty

- **Evidence:** `source-verified`. `manureManagementStatus` (`src/farmbench/engine/manure-management.ts:204-330`) sets `initialFilingStatus: 'required_not_filed'` when `mmpRequired`, but `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts:686`) returns immediately when `plan.initialFiledAt === undefined`. No other path posts a notice or fine for an unfiled plan. A 12,501 kg stockpile (0.04 AU/kg) is over the 500 AU threshold and can remain unfiled for the whole season at zero cost.
- **Fix:** publish a named initial-filing due day (e.g. `MMP_INITIAL_FILING_DUE_DAYS`) in `manureManagementStatus` / `complianceRequirements`, and make the Night sweep evaluate applicability from catalog-derived state (or a persisted over-threshold stamp) so an unfiled required plan posts a dated `MMP_INITIAL_FILING_LATE` penalty via `postLedgerEntry` once, with `enablingTool: 'file_report'`.
- **Positive regression:** register a 25,000 kg stockpile, pass the due day without filing → exactly one dated penalty and a `file_report`-mapped notice; the next Night does not double-charge.
- **Negative regression:** file `report_type=mmp` before the due day → no penalty ever posts; fees post once.

### STK-03 — The `NOTICE_TO_COMPLY` overdue-fine branch has no live producer

- **Evidence:** `source-verified`. `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:620-680`) looks for a notice with `code === 'NOTICE_TO_COMPLY'`, then accrues `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` (500 ¢/day) past `noticeToComplyDeadline` (`issuedDay + 14`). No code in `src/` ever appends a `NOTICE_TO_COMPLY` notice; only two unit tests inject one. In a real run the branch is unreachable and the `NOTICE_FINE` notice is never produced.
- **Fix:** emit a dated `NOTICE_TO_COMPLY` notice from the missed-duty path (e.g. on an overdue `manure_storage` freeboard duty or a missed pickup) with `day`/`yearIndex`, or remove the dead branch and document that notice fines are not modelled.
- **Positive regression:** trigger an overdue duty → a `NOTICE_TO_COMPLY` notice appears with its due date; after 14 days the Night posts one daily fine and a `NOTICE_FINE` notice; a repeat Night does not duplicate.
- **Negative regression:** an on-time collection produces no notice and no fine.

## Medium

### STK-04 — Annual MMP fee cadence is unreachable inside a year-0 season

- **Evidence:** `source-verified`. `mmpCadenceWindow` (`manure-management.ts:98-136`) starts `dueYears` at `filedAt.yearIndex + 1`. A year-0 filing therefore yields no due/overdue year inside the 365-day horizon; `manureManagementAnnualFeeDueYears`, `mmpCadenceView` and `sweepMmpDeadlines` cannot raise the annual fee or its 10 % late penalty.
- **Fix:** seed a prior-year plan for scenarios that need in-horizon cadence (and allow `initialFiledAt.yearIndex === -1` in `assertManureManagementPlanState`), or add a published first-anniversary hook; otherwise label the first-year cadence as out of scope in `get_mmp_status.annualUpdateEnforcement`.
- **Positive regression:** a plan filed in the prior year with an anniversary inside the horizon makes `annualFeeDueYearIndices` include year 0 and a missed update posts the penalty once.
- **Negative regression:** an annual update filed on or before the anniversary posts no penalty and advances `lastAnnualFeePaidYearIndex`.

### STK-05 — `get_mmp_status.facilities` omits the registered stockpile

- **Evidence:** `source-verified`. `manureManagementStatus` adds `manureStorageAnimalUnits(state)` (0.04 AU/kg) to `animalUnitCapacity` (`manure-management.ts:239-244`) but builds the `facilities` array only from catalog `manureFacilities` and `housings`. A 25,000 kg stockpile lifts `effectiveAnimalUnits` to 1,000 while `facilities` is empty; `apply_manure` then reports `facilityRead: 'not_exposed_barn_card_only'`.
- **Fix:** append the registered `extendedSystems.manureStorage.facilities` rows (id/kind/capacityKg/contributingAu) to `facilities` (or a sibling `storageFacilities`) and surface the same rows in `manureReadinessObservation`.
- **Positive regression:** register a 25,000 kg stockpile → `get_mmp_status.facilities` includes it with `contributingAu: 1000`.
- **Negative regression:** with no storage seam, `facilities` contains only catalog entries.

### STK-06 — Land application has no spread work order and no spreader-capacity gate

- **Evidence:** `source-verified`. `apply_manure` (`src/farmbench/tools/registry/manure.ts`) and `applyFinishedCompost` mutate field soil synchronously with no machine/implement binding and no work order; the result states `laborMachineryAndSpreadingCost: 'not_modeled'`. The "insufficient spreader capacity" failure mode has no code path.
- **Fix:** route spreading through a scheduler work order binding a spreader (like lime/fertilizer), or add a state-derived spreader check to the handler (reject with `PREREQUISITE`/`CAPACITY_EXCEEDED` naming `buy_machine`/`configure_machine`) and post a spreading cost via `postLedgerEntry`.
- **Positive regression:** with a bound spreader, the spread succeeds and debits the spread cost.
- **Negative regression:** without a spreader, the call is rejected with an enabling tool and no soil/cash change.

### STK-07 — A second cured windrow on the same field and day skips the amendment charge and record

- **Evidence:** `source-verified`. `applySoilAmendment` returns `{ ok: true, state unchanged, costCents: 0 }` for a same-day same-amendment record (`src/farmbench/engine/soil-amendments.ts:252-260`). `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:979-1090`) ignores that and still adds the second windrow's N/P/K through `applyNutrients` and removes the windrow.
- **Fix:** make `applySoilAmendment` return `applied: boolean` (or compare `applied.state !== state`); when false, have `applyFinishedCompost` return `ALREADY_APPLIED` (or charge a fresh record) before adding nutrients, leaving the windrow unconsumed.
- **Positive regression:** two cured windrows to two different fields on one day each charge; two to the same field on one day → the second returns `ALREADY_APPLIED`, cost 0, no soil delta.
- **Negative regression:** applying the same windrow twice → the second returns `NOT_FOUND`, state unchanged.

### STK-08 — Stored stockpile mass cannot be spread after the herd pool is empty or sold

- **Evidence:** `source-verified`. `apply_manure` rejects `manureKg > herd.manureKg` (`INSUFFICIENT_INVENTORY`) before `drawManureFromStorage`. When the herd is sold (pool 0) the stockpile can still hold mass but is only reachable through `haulManure` or `buildCompostPile` (which use `facility.levelKg` as authority).
- **Fix:** let `apply_manure` draw from storage when the facility holds the mass (`available = max(herdKg, facilityLevelKg)` with the source recorded), or expose a documented storage-spread tool action.
- **Positive regression:** empty the herd pool, keep a full stockpile, `apply_manure` succeeds and reduces `levelKg` and `massLedger.appliedKg` once.
- **Negative regression:** requesting more than both pool and storage returns `INSUFFICIENT_INVENTORY` with no state change.

### STK-09 — Opening fields lack setback distances, so the first spread is penalised with no enabling hint

- **Evidence:** `source-verified`. No opening path stamps `distanceToWaterM`/`distanceToWellM`/`distanceToHouseM` (`withFieldSetbacks` is only called from `set_field_setbacks`, `registry/water.ts:684`). `apply_manure` (`registry/manure.ts:585-604`) and `applyFinishedCompost` (`manure-storage.ts:1030-1045`) treat undefined distances as unknown: they halve efficacy, record a `manure_runoff` violation and return only a `setback_unknown:state_distances_required` warning string — no `enablingTool: 'set_field_setbacks'`.
- **Fix:** stamp field setbacks at opening from parcel features in `createRun`, and/or add `enablingTool: 'set_field_setbacks'` to the spread result when distances are undefined.
- **Positive regression:** a fresh run's spread returns `enablingTool: set_field_setbacks`; after calling it, the same spread has no `setback_unknown` warning and full efficacy.
- **Negative regression:** a field with distances and a buffer still receives the calibrated breach check.

### STK-10 — The freeboard `manure_storage` duty is never scheduled and a missed pickup is notice-only

- **Evidence:** `source-verified`. `WASTE_DUTY_REGULATIONS.manure_storage` (`waste-system.ts:857-862`) and `DUTY_COST_CENTS.manure_storage = 8_000` exist, but `advanceWasteNightTick` (`:700-760`) only pushes `spill_cleanup` and `dead_stock` into `missedDuties`; nothing checks stockpile freeboard for the duty. A missed pickup emits `COLLECTION_MISSED` with a marker but no ledger fine. `get_waste_status` publishes no duty list or cost.
- **Fix:** when a stockpile is below its freeboard band, add `manure_storage` to `missedDuties` (once per due event) or charge it through a bounded once-per-due-event fine; publish the duty list, costs and regulations in `get_waste_status`; derive the default `collect_waste` duty from persisted state instead of always `container_return`.
- **Positive regression:** a stockpile below freeboard inspected with `manure_storage` sampled → `chargeWasteDuty` posts 8,000 ¢ once and a notice appears; a compliant store → no charge.
- **Negative regression:** a clean state still defaults to `container_return`; an unknown duty returns `VALIDATION_ERROR` with the allowed list.

### STK-11 — Home-made compost double-credits nitrogen and is billed the purchased-compost tariff

- **Evidence:** `source-verified`. `applyFinishedCompost` calls `applySoilAmendment('compost')`, which charges `field.acres × 4,200 ¢` (`AMENDMENT_PROFILES.compost.costCentsPerAcre`, `soil-amendments.ts:28-37`) and adds the `compost` amendment record (18 kg ha⁻¹ slow-release N, uptake 1.04, water +0.08). It then independently calls `calculateManureNutrients` and `applyNutrients` with the windrow's manurial N/P/K, so the same mass is credited twice.
- **Fix:** split a `compost_manure` amendment profile without the purchased tariff and either the slow-release N credit or the immediate manure N — not both; keep one authority for the N credit.
- **Positive regression:** applying one finished windrow credits N once and reports the stacking/spreading cost consistently.
- **Negative regression:** the second same-windrow apply is rejected; the amendment record does not double the active credit.

## Low

### STK-12 — Closed `manage_manure` schema rejects snake_case aliases the handler reads

- **Evidence:** `source-verified`. `MANURE_ARG_SCHEMA` (`registry/manure-storage.ts:35-48`) declares only camelCase; `TOOL_ARG_ALIASES` (`registry-types.ts`) contains `field_id` but not `facility_id`, `windrow_id`, `capacity_kg`, `feedstock_kg` or `distance_km`, which the handler reads with `stringArgAny`/`numberArg`. A snake_case call fails boundary validation.
- **Fix:** add the snake_case properties to `MANURE_ARG_SCHEMA` and `TOOL_ARG_ALIASES`, or delete the unused aliases; add a schema-parity test.
- **Positive regression:** `manage_manure action=register facility_id=X kind=stockpile capacityKg=1000` is accepted.
- **Negative regression:** an undeclared key still returns `VALIDATION_ERROR` at the named path.

### STK-13 — Facility condition decays with no repair path or operational effect

- **Evidence:** `source-verified`. `structuresWearNight` lowers `conditionPct` by 0.5 every 30 days (`finance/structure-wear-night.ts:14-49`); `manureFacilityNavValueCents` prices NAV at `cost × condition/100`. No tool restores condition, and capacity/overflow ignore it.
- **Fix:** add a bounded `repair` action to `manage_manure` (or link to `repair_infrastructure_asset`) priced through `postLedgerEntry`, surfaced with an enabling tool.
- **Positive regression:** repair restores condition toward 100 and debits one bounded cost; never exceeds 100.
- **Negative regression:** at low cash repair returns `INSUFFICIENT_FUNDS` and state is unchanged.

### STK-14 — `apply_manure` declares no required-argument groups

- **Evidence:** `source-verified`. `apply_manure` has no entry in `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts`) while its handler requires `herd_id`, `field_id`, `manure_kg` and `application_method`; an empty call returns `UNKNOWN_FIELD`/`UNKNOWN_ID` instead of a boundary `VALIDATION_ERROR`.
- **Fix:** add `apply_manure` required groups for `fieldId/field_id`, `herdId/herd_id`, `manureKg/manure_kg`, `applicationMethod/application_method`.
- **Positive regression:** an empty `apply_manure` returns `VALIDATION_ERROR` naming the first missing group.
- **Negative regression:** a fully specified call still succeeds.

### STK-15 — Feedlot daily-manure estimator falls through to the beef-cow baseline

- **Evidence:** `source-verified`. `calibratedSpecies` (`manure-storage.ts:293-302`) handles `layer`, `broiler`, `sheep`, `swine`, `guardian_dog` and otherwise returns `beef_cow_calf` (25 kg/head/day). `feedlot` therefore uses the 25 kg rate rather than the calibrated `beef_feedlot` 20 kg rate.
- **Fix:** add `if (speciesId === 'feedlot') return 'beef_feedlot';`.
- **Positive regression:** 100 feedlot head → `dailyManureKg` 2,000 kg.
- **Negative regression:** 100 swine → `swine_finish` rate; 100 beef cow-calf → 2,500 kg.

### STK-16 — Zero-caller helper and duplicate real threshold

- **Evidence:** `source-verified`. `mmpOverduePenaltyCents` (`manure-storage.ts:1356`) has no production caller (only a unit test); the live readout is `mmpCadenceView(...).overduePenaltyCents`. `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`compliance.ts`) has no production caller; the enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold`.
- **Fix:** make `mmpConstructionPermitRequired` read the single threshold authority and either delete `mmpOverduePenaltyCents` or explicitly annotate it as a test wrapper; add a policy check for uncalled exported helpers.
- **Positive regression:** a test asserts the two 1,000 AU values agree and `mmpConstructionPermitRequired(999) === false`, `(1000) === true`.
- **Negative regression:** `mmpCadenceView().overduePenaltyCents` stays equal to the wrapper result.

### STK-17 — Tool responses drop the engine cost/nutrient receipt

- **Evidence:** `source-verified`. `manage_manure action=register` returns `{ facilityId }` while the engine returns `{ id, costCents }`; `action=apply` returns only `{ id }` and drops `nutrients`, `finishedKg`, `lostKg`, `efficacyFactor`, `costCents`; `action=status` omits `overflowFineCents` and `conditionPct` from `facilities[]` (published only in `get_observation.manureReadiness`).
- **Fix:** forward `costCents` on register, `result.data` on apply, and add `overflowFineCents`/`conditionPct` to status facilities.
- **Positive regression:** register reports the paid cents; apply reports the cost and nutrient effect.
- **Negative regression:** response keys stay additive; existing keys are unchanged.

### STK-18 — Localized naming, ordering, code and unit drift

- **Evidence:** `source-verified`. (a) `MANURE_STORAGE_KINDS.stockpile.label` is `Solid stockpile` (the prompt says "Manure stockpile"). (b) `manage_manure` (`registry/manure-storage.ts:123`) and `activate_pollution_rider` (`registry/manure.ts:881`) both use order `19.1`, a deterministic tie in registry sort. (c) Duplicate facility and already-cured windrow both return `ALREADY_CONTAINED`; insufficient cash is `INSUFFICIENT_FUNDS` in register/haul but `INSUFFICIENT_CASH` in `activate_pollution_rider`. (d) `manureFacilityRegistrationCostCents('stockpile', 1)` rounds `0.4` to 0 cents — a free 1 kg facility. (e) `manureStorageSafe`'s doc comment says an unsafe store "blocks further spreading", while the live callers only halve efficacy and record a violation.
- **Fix:** align the label with the published name; give `manage_manure` a distinct order (e.g. `19.25`); use a distinct duplicate code (e.g. `DUPLICATE_ID`); floor registration cost at 1 cent for positive capacity; correct the `manureStorageSafe` comment (or make the caller block).
- **Positive regression:** one order value per tool; registering a 1 kg stockpile debits at least 1 ¢; status labels `stockpile` as "Manure stockpile".
- **Negative regression:** 25,000 kg stockpile still costs exactly 10,000 ¢; capacity/overflow behaviour unchanged.

## Summary

| ID | Severity | Area | Current source status |
|---|---|---|---|
| STK-01 | High | Disposal / invariants | dispose rejected after a windrow or stale overflow mark |
| STK-02 | High | Compliance | unfiled required MMP has no deadline/penalty |
| STK-03 | High | Compliance | `NOTICE_TO_COMPLY` overdue-fine branch has no producer |
| STK-04 | Medium | Compliance / horizon | annual MMP cadence unreachable in year 0 |
| STK-05 | Medium | Observation / MMP | stockpile omitted from `get_mmp_status.facilities` |
| STK-06 | Medium | Application | no spread work order / spreader-capacity gate |
| STK-07 | Medium | Composting | same-day duplicate skips amendment charge |
| STK-08 | Medium | Land return | stored mass not spreadable after herd pool empty |
| STK-09 | Medium | Setbacks | opening fields lack distances; no enabling tool |
| STK-10 | Medium | Waste duty | freeboard duty not scheduled; missed pickup notice-only |
| STK-11 | Medium | Economics | compost double-credits N and charges 4,200 ¢/acre |
| STK-12 | Low | Schema parity | snake_case aliases rejected |
| STK-13 | Low | Facility upkeep | condition decays with no repair path |
| STK-14 | Low | Schema | missing required-argument groups |
| STK-15 | Low | Generation estimator | feedlot mapping fallback |
| STK-16 | Low | Helper drift | zero-caller helper; duplicate 1,000 AU threshold |
| STK-17 | Low | Response shape | dropped cost/nutrient fields |
| STK-18 | Low | Naming / order / code | label, order tie, code reuse, 1 kg free facility, stale comment |


## Implementation status (2026-01-02)

All findings below were re-checked against the current shared working tree after parallel
manure-entity workers had already landed overlapping fixes. Remaining gaps were completed
and regression-tested in `tests/unit/entity-readiness/manure-stockpile.test.ts`.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| STK-01 | High | Implemented and verified (shared fix, confirmed) | `src/farmbench/tools/registry/manure-storage.ts` dispose branch: rejects live windrows, clears `manureOverflowMarks`, adds `dispose_windrow`; `src/farmbench/engine/manure-storage.ts#discardCompostWindrow` | `manure-stockpile.test.ts` "STK-01": windrow blocks dispose, discard+haul+dispose succeeds; overflow mark cleared on dispose; `assertStateInvariants` passes |
| STK-02 | High | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/compliance.ts#sweepUnfiledMmpInitial`, `MMP_INITIAL_FILING_DEADLINE_DAY`, `sweepMmpDeadlines`, `complianceRequirements` | `manure-stockpile.test.ts` "STK-02": a 2.3M kg stockpile (≥500 AU under the 180-day conversion) posts one `MMP_INITIAL_FILING_OVERDUE` penalty after day 90; repeat sweep does not double-charge |
| STK-03 | High | Implemented and verified (this pass) | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`: missed-duty inspection block now emits a dated `NOTICE_TO_COMPLY` notice (`enablingTool: 'collect_waste'`); existing overdue-fine branch now has a live producer | `manure-stockpile.test.ts` "STK-10 & STK-03": missed duty → `NOTICE_TO_COMPLY`; overdue night → one `NOTICE_FINE`; repeat night does not duplicate |
| STK-04 | Medium | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/scenario.ts#StartingStateOptions.manureManagementPlan`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState` allows `filedAt.yearIndex === -1` | `manure-stockpile.test.ts` "STK-04": prior-year plan makes year 0 annual fee due and penalises a missed update |
| STK-05 | Medium | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/manure-management.ts#manureManagementStatus`: appends `manure-storage:<id>` facility rows with `contributingAu` and `capacityKg` | `manure-stockpile.test.ts` "STK-05": registered stockpile appears with its contributing AU; no-storage farms keep only catalog rows (pit test) |
| STK-06 | Medium | Implemented and verified (shared fix, confirmed; spread cost is provisional 500¢/acre) | `src/farmbench/tools/registry/manure.ts#hasManureSpreader`, spreader rejection + `MANURE_SPREAD_COST_CENTS_PER_ACRE` ledger posting; `src/farmbench/tools/registry/manure-storage.ts#hasFertilizeSpreader`; `src/farmbench/engine/manure-application.ts#MANURE_SPREAD_COST_CENTS_PER_ACRE` | `manure-stockpile.test.ts` "STK-06": no spreader → `INSUFFICIENT_CAPACITY` (`buy_machine`) with unchanged cash; with spreader → `OK` + spread cost (pit test) |
| STK-07 | Medium | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` returns `idempotent`; `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` returns `PRECONDITION_FAILED` before applying nutrients | `manure-stockpile.test.ts` "STK-07": second same-field/same-day windrow refused, cash unchanged, windrow retained |
| STK-08 | Medium | Implemented and verified (shared fix, confirmed) | `src/farmbench/tools/registry/manure.ts#applyManure`: `availableManureKg = max(herdPool, storageAvail)`, storage draw once, `manureSource` reported | `manure-stockpile.test.ts` "STK-08": empty herd pool, stockpile spread succeeds, `manureSource: 'storage'`, facility level drops |
| STK-09 | Medium | Implemented and verified (this pass for enabling hint; opening stamping shared) | `src/farmbench/engine/scenario.ts#parcelSetbackDistances` stamps opening setbacks; `src/farmbench/tools/registry/manure.ts` and `src/farmbench/tools/registry/manure-storage.ts` add `enablingTool: 'set_field_setbacks'` when distances are undefined | `manure-stockpile.test.ts` "STK-09": spread with stripped distances returns `enablingTool: set_field_setbacks`; after `set_field_setbacks` no `setback_unknown` warning |
| STK-10 | Medium | Implemented and verified (this pass: freeboard duty scheduling; shared: duty catalogue, default duty, missed-pickup fine) | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`: stockpile past `MANURE_STORAGE_DUTY_FILL_PCT` adds `manure_storage` to `missedDuties`; `src/farmbench/tools/registry/operations.ts` preview mirrors it; `get_waste_status` publishes `dutyRegulations` + `defaultDuty`; `defaultWasteDutyForState` derives duty from persisted state; missed pickup charges the derived duty once | `manure-stockpile.test.ts` "STK-10 & STK-03": full stockpile preview includes `manure_storage`; `defaultWasteDutyForState` returns `manure_storage`; clean state defaults to `container_return` (pit test) |
| STK-11 | Medium | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`: `costCentsOverride` = `finishedKg × COMPOST_APPLICATION_CENTS_PER_KG`, `nitrogenCreditKgHa: 0`, `appliedKg` recorded | `manure-stockpile.test.ts` "STK-11": apply cost = `finishedKg × 5¢`, below the 4,200¢/acre catalog charge |
| STK-12 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` includes `facility_id`, `windrow_id`, `capacity_kg`, `feedstock_kg`, `distance_km`; schema alias expansion validates them | `manure-stockpile.test.ts` "STK-12": `facility_id`/`capacity_kg` register a stockpile |
| STK-13 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/manure-storage.ts#repairManureFacility`; `manage_manure action=repair`; condition alert | `manure-stockpile.test.ts` "STK-13": repair restores 100%, debits cash |
| STK-14 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.apply_manure` | `manure-stockpile.test.ts` "STK-14": empty `apply_manure` → boundary `VALIDATION_ERROR` |
| STK-15 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/manure-storage.ts#calibratedSpecies` via `normalizeCalibratedSpeciesId` | `manure-stockpile.test.ts` "STK-15": 100 feedlot head → 2,000 kg/day |
| STK-16 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/engine/manure-management.ts#mmpConstructionPermitRequired` reads `CONSTRUCTION_REVIEW_AU_THRESHOLD`; `mmpOverduePenaltyCents` now has an observation caller | `manure-stockpile.test.ts` "STK-16": 999→false, 1000→true, threshold = 1,000 |
| STK-17 | Low | Implemented and verified (shared fix, confirmed) | `src/farmbench/tools/registry/manure-storage.ts`: register forwards `costCents`, apply forwards `costCents/nutrients/finishedKg/lostKg/efficacyFactor`, status publishes `overflowFineCents`/`conditionPct` | `manure-stockpile.test.ts` "STK-17": register reports 10,000¢ for 25,000 kg |
| STK-18 | Low | Implemented and verified (this pass + shared) | `src/farmbench/engine/manure-storage.ts`: label `Manure stockpile`, 1¢ cost floor, duplicate facility returns `DUPLICATE_ID`; `src/farmbench/tools/registry/manure-storage.ts` order `19.25`; `src/farmbench/engine/waste-system.ts#manureStorageSafe` comment corrected | `manure-stockpile.test.ts` "STK-18": label, cost floor, distinct order, `DUPLICATE_ID`; 25,000 kg still 10,000¢ |

### Note on source-derived arithmetic

The original audit priced a 25,000 kg stockpile at 1,000 AU using the older
`MANURE_STORAGE_AU_PER_KG_CAPACITY = 0.04`. The current shared tree deliberately uses the
180-day storage-design conversion (`1 / (25 kg/day × 180 days) ≈ 0.000222 AU/kg`), so
25,000 kg is 5.56 AU and the 500 AU MMP threshold needs ~2.25M kg. The regression tests use
2.3M kg for threshold cases and 25,000 kg for cost cases. Registration cost (0.4¢/kg) and
overflow fine (8,000¢) are unchanged.
