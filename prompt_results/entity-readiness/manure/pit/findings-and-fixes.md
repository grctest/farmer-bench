# Findings and fixes — manure pit (`pit`)

Re-derived from current source on 2026-12-29. Evidence classes: `source-verified` unless stated. No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) · **Low** (localized schema/document/helper drift).

## Critical

None found.

## High

### PIT-01 — Required initial MMP filing has no deadline or penalty

- **Evidence:** `source-verified`. `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts`) returns immediately when `plan.initialFiledAt === undefined`; `complianceRequirements` only adds `mmp:annual_update` rows once a plan exists. `get_mmp_status` reports `initialFilingStatus: 'required_not_filed'` and `initialFilingFeeQuoteCents: 25_000`, but nothing charges a late an unfiled plan. A >500 AU pit can stay unfiled for the full 365-day run at zero cost.
- **Fix:** in `manureManagementStatus`/`complianceRequirements`, publish an initial-filing due day (e.g. a published `MMP_INITIAL_FILING_DUE_DAYS` constant, or the anniversary of the first day over threshold), and make `sweepMmpDeadlines` evaluate applicability from persisted state (or pass catalog-derived `mmpRequired` into the Night sweep) so a required-but-unfiled plan posts a dated `MMP_INITIAL_FILING_LATE` penalty through `postLedgerEntry` with `enablingTool: 'file_report'`. Do not change the initial fee for timely filers.
- **Positive regression:** register a 13,000 kg pit, advance past the due day without filing, assert a single dated penalty, a `file_report` notice, and no double charge on the next night.
- **Negative regression:** file via `file_report report_type=mmp` before the due day; assert the penalty is never posted and the initial $250 fee is posted once.

## Medium

### PIT-02 — Annual MMP fee and late penalty unreachable in one 365-day run

- **Evidence:** `source-verified`. `mmpCadenceWindow` (`src/farmbench/engine/manure-management.ts`) starts `dueYears` at `filedAt.yearIndex + 1`; the opening state has no plan, the invariant requires `initialFiledAt.yearIndex >= 0`, and the scored horizon is year 0. `manureManagementAnnualFeeDueYears` therefore returns `[]` and `mmpCadenceView`/`sweepMmpDeadlines` never produce a due year in a one-season run.
- **Fix:** allow a scenario/opening-state preset to carry a pre-existing `manureManagementPlan` filed in the prior crop year (or add a published `MMP_ANNUAL_FEE_PRE_ACCRUED` hook), and update `assertManureManagementPlanState` to permit `initialFiledAt.yearIndex === -1` for seeded running farms. Alternatively document the first-year annual fee as out of scope in `get_mmp_status.annualUpdateEnforcement` so the agent is not promised an in-horizon gate.
- **Positive regression:** seed a plan filed in the prior year with anniversary inside the horizon; assert `manureManagementAnnualFeeDueYears` includes the current year and a missed update posts the 10% / cap penalty once.
- **Negative regression:** file the annual update on the anniversary; assert no penalty and `lastAnnualFeePaidYearIndex` advances.

### PIT-03 — `get_mmp_status.facilities` omits registered storage facilities

- **Evidence:** `source-verified`. `manureManagementStatus` (`src/farmbench/engine/manure-management.ts`) adds `manureStorageAnimalUnits(state)` to `animalUnitCapacity`, but its `facilities` array is built only from catalog `manureFacilities` and housings. Registering a 13,000 kg pit raises `animalUnitCapacity` to 520 AU while `facilities` still lists only the catalog barns.
- **Fix:** append registered `extendedSystems.manureStorage.facilities` to the returned `facilities` array (with `instanceId`, `kind`, `designHeadCapacity` or `capacityKg`, `contributingAu`) or expose a sibling `storageFacilities` array; add it to the observation `manureReadinessObservation` if not already there.
- **Positive regression:** register a 13,000 kg pit and call `get_mmp_status`; assert the row appears with 520 AU contribution and the pricing fields.
- **Negative regression:** with no storage seam, assert `facilities` contains only catalog facilities.

### PIT-04 — Land application has no spread work order or spreader-capacity gate

- **Evidence:** `source-verified`. `apply_manure` (`src/farmbench/tools/registry/manure.ts`) mutates field soil directly; there is no work order, no machine/spreader binding, and the result states `laborMachineryAndSpreadingCost: 'not_modeled'`. The prompt's "insufficient spreader capacity" failure mode has no code path.
- **Fix:** either (a) create a spread work order through the scheduler, binding a spreader with capacity like lime/fertilizer orders, or (b) add a state-derived spreader check to `apply_manure` (reject or cut efficacy with `PREREQUISITE`/`CAPACITY_EXCEEDED` naming `buy_machine`/`configure_machine`) and book a `spreading` cost through `postLedgerEntry`. Pick one authority and keep the them in `applicationRules`.
- **Positive regression:** with a claimed spreader and capacity, a manure application succeeds and debits the cost; without a spreader it fails with an enabling tool.
- **Negative regression:** reject a capacity request above the bound spreader; assert field soil and cash unchanged.

### PIT-05 — Second same-day compost windrow bypasses the amendment charge

- **Evidence:** `source-verified`. `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts`) calls `applySoilAmendment(state, fieldId, 'compost', clock)`. For a second windrow on the same field on the same day, `applySoilAmendment` returns `{ ok: true, state unchanged, data: { costCents: 0 } }` because of its same-day idempotency record, but `applyFinishedCompost` does not inspect that result; it continues and adds the second windrow's N/P/K through `applyNutrients` and removes the windrow.
- **Fix:** have `applySoilAmendment` distinguish a fresh record from the idempotent re-hit (e.g. return `applied: true|false` or compare `applied.state !== state`), and make `applyFinishedCompost` treat a same-day re-hit on that field as `ALREADY_APPLIED` (or charge a new record) before adding nutrients. Keep the windrow unconsumed on refusal.
- **Positive regression:** two cured windrows applied to different fields on one day each charge the amendment cost and each add nutrients; two on the same field on the same day: second returns `ALREADY_APPLIED`, cost 0, no additional soil nutrient delta.
- **Negative regression:** apply the same windrow twice; second returns `NOT_FOUND` and changes no state.

## Low

### PIT-06 — Waste duty is caller-selected and `get_waste_status` hides duty/regulation data

- **Evidence:** `source-verified`. `collect_waste` (`src/farmbench/tools/registry/operations.ts`) defaults `dutyKind` to `container_return` when omitted; the `manure_storage` duty (8,000¢) is charged only if the caller names it or a seeded `wasteInspectionOutcome` sample happens to include it. `get_waste_status` exposes no duty list, cost or regulation (the `WASTE_DUTY_REGULATIONS` table is used only inside `wasteInspectionOutcome`, whose notice prints counts only).
- **Fix:** publish `WASTE_DUTY_REGULATIONS`/`wasteDutyCostCents` in `get_waste_status`, and derive a default duty from persisted state (a facility over the freeboard threshold or an uncontained spill → the relevant duty) instead of always `container_return`; validate the named duty against the state-derived candidate.
- **Positive regression:** with a full pit, `get_waste_status` lists the `manure_storage` duty/cost and `collect_waste` with no `duty` charges `manure_storage`.
- **Negative regression:** a clean state with no pit still defaults to `container_return`; unknown duty still returns `VALIDATION_ERROR` with the allowed list.

### PIT-07 — Feedlot daily-manure estimator maps to the beef-cow baseline

- **Evidence:** `source-verified`. `calibratedSpecies` in `src/farmbench/engine/manure-storage.ts` maps `layer`/`broiler`/`sheep`/`swine`/`guardian_dog` but falls through to `beef_cow_calf` for `feedlot`; the calibrated `beef_feedlot` baseline is 20 kg/head/day versus `beef_cow_calf` 25. `dailyManureKg` and the `daysToFull` fallback overstate feedlot generation by 25%.
- **Fix:** add `if (speciesId === 'feedlot') return 'beef_feedlot'`.
- **Positive regression:** 100 feedlot head → `dailyManureKg` = 2,000 kg, not 2,500.
- **Negative regression:** 100 swine → still 150 kg; 100 beef cow-calf → 2,500 kg.

### PIT-08 — `manage_manure` handler aliases are rejected by its closed schema

- **Evidence:** `source-verified`. `manureStorageToolEntries` declares a closed `MANURE_ARG_SCHEMA` without `facility_id`/`windrow_id`/`field_id`, while the handler reads them via `stringArgAny`. `validateToolArgs` uses the closed `inputSchema` for hand-written tools, so those aliases return `VALIDATION_ERROR` before `normalizeToolArgKeys` runs (`field_id` is in the global alias map, not in the closed schema).
- **Fix:** either add the snake_case alias properties to `MANURE_ARG_SCHEMA` and to `TOOL_ARG_ALIASES`, or remove the alias reads from the handler. Add a schema parity test.
- **Positive regression:** `manage_manure action=register facility_id=X kind=pit capacityKg=13000` is accepted.
- **Negative regression:** an undeclared key is still rejected with `VALIDATION_ERROR` at the named path.

### PIT-09 — Facility condition decays with no repair path or operational effect

- **Evidence:** `source-verified`. `structuresWearNight` lowers `facility.conditionPct` by 0.5 on day%30, and `manureFacilityNavValueCents` values the facility at `registrationCost × condition/100`. No `manage_manure` action or other tool restores condition, and capacity/overflow do not depend on condition. After 12 months the pit loses 6% of basis and the agent has no recovery action.
- **Fix:** add a bounded `repair` action to `manage_manure` (or link to `repair_infrastructure_asset`) that prices restoration through `postLedgerEntry`, and surface it with an enabling tool in `manureAlerts`.
- **Positive regression:** repair restores condition toward 100 and debits a bounded cost once; condition never exceeds 100.
- **Negative regression:** with condition 0, repair is still allowed at the published cost (or returns `INSUFFICIENT_FUNDS` without state change).

### PIT-10 — `apply_manure` declares no required argument groups

- **Evidence:** `source-verified`. `apply_manure` is a generated-schema tool and has no entry in `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts`), while the handler requires `herd_id`, `field_id`, `manure_kg` and `application_method`. An empty call falls through to `UNKNOWN_FIELD`/`UNKNOWN_ID` instead of a boundary `VALIDATION_ERROR`.
- **Fix:** add `apply_manure` to `REQUIRED_TOOL_ARGS` with groups `[['fieldId','field_id']]`, `[['herdId','herd_id']]`, `[['manureKg','manure_kg']]`, `[['applicationMethod','application_method']]`.
- **Positive regression:** empty `apply_manure` returns `VALIDATION_ERROR` naming the first missing group.
- **Negative regression:** a fully specified call still succeeds through dispatch.

### PIT-11 — Missed waste collection is notice-only

- **Evidence:** `source-verified`. `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts`) emits a `COLLECTION_MISSED` notice and marker but posts no ledger entry; the missed-duties list used by `wasteInspectionOutcome` contains only `spill_cleanup` and `dead_stock`, so a missed pickup never prices a fine.
- **Fix:** either add `manure_storage`/`container_return` to the missed-duty sampling when the persisted collection is overdue, or post a bounded once-per-due-event fine through `postLedgerEntry` (with the due ordinal as its once-key).
- **Positive regression:** leave the pickup overdue one cadence, assert one dated fine/notice and `enablingTool`; a repeat night does not add another.
- **Negative regression:** `collect_waste` on the due day posts no missed-collection penalty and resets `lastCollectionDay`.

## Summary

| ID | Severity | Area | Status in current source |
|---|---|---|---|
| PIT-01 | High | Compliance | missing initial-filing deadline/penalty |
| PIT-02 | Medium | Compliance / horizon | annual fee unreachable in 365 days |
| PIT-03 | Medium | Observation / MMP | storage facility omitted from MMP facilities |
| PIT-04 | Medium | Application | no spread work order / spreader gate |
| PIT-05 | Medium | Composting | same-day duplicate cost bypass |
| PIT-06 | Low | Waste duty | duty hidden + caller default |
| PIT-07 | Low | Generation estimator | feedlot mapping |
| PIT-08 | Low | Schema parity | snake_case aliases rejected |
| PIT-09 | Low | Facility upkeep | condition decays with no repair |
| PIT-10 | Low | Schema | missing required-arg groups |
| PIT-11 | Low | Waste collection | notice-only miss |

None of these is a state-corruption or money-mint path; the existing double-credit guards (`saleSettled`, `storageDrawn`, `curedOnYearIndex`, `mmp_penalized:*`, `waste_*` markers) are `source-verified`.
## Implementation status (completed 2027-01-02)

All eleven findings are **Implemented and verified** in the current source. Regression coverage lives in `tests/unit/entity-readiness/manure-pit.test.ts` (16 tests, all passing).

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| PIT-01 | High | Implemented and verified | `src/farmbench/engine/compliance.ts` — `sweepUnfiledMmpInitial`, `MMP_INITIAL_FILING_DEADLINE_DAY` (90), `MMP_INITIAL_PENALTY_PREFIX`, `MMP_INITIAL_FILING_OVERDUE` notice, `noticeEnablingTool` mapping | `manure-pit.test.ts` PIT-01: unfiled required pit at day 91 posts one dated fine + notice, repeat Night does not recharge; on-time filed plan is never penalised |
| PIT-02 | Medium | Implemented and verified | `src/farmbench/engine/scenario.ts` (`StartingStateOptions.manureManagementPlan`); `src/farmbench/engine/state/manure-invariants.ts` permits prior-year `initialFiledAt.yearIndex === -1`; `manure-management.ts` `mmpCadenceWindow` computes due years from the prior-year filing | `manure-pit.test.ts` PIT-02: prior-year plan → `manureManagementAnnualFeeDueYears` contains 0, missed update posts `mmp_penalized:0` once |
| PIT-03 | Medium | Implemented and verified | `src/farmbench/engine/manure-management.ts` — `manureManagementStatus` now appends `storageFacilities` rows (`instanceId: manure-storage:<id>`, `storageKind`, `capacityKg`, `contributingAu`) | `manure-pit.test.ts` PIT-03: registered pit row present with capacity + >500 AU; no storage seam leaves only catalog rows |
| PIT-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure.ts` — `hasManureSpreader` gate + `INSUFFICIENT_CAPACITY`/`buy_machine`, `spreadCostCents` ledger post, `laborMachineryAndSpreadingCost: 'modeled_spread_cost'` | `manure-pit.test.ts` PIT-04: no spreader → `INSUFFICIENT_CAPACITY` with `buy_machine`, cash unchanged; with spreader → OK and spread cost debited |
| PIT-05 | Medium | Implemented and verified | `src/farmbench/engine/soil-amendments.ts` — idempotent re-hit returns `data.idempotent: true`; `src/farmbench/engine/manure-storage.ts` `applyFinishedCompost` refuses the re-hit with `PRECONDITION_FAILED` before nutrients | `manure-pit.test.ts` PIT-05: second cured windrow on same field/day refused, state unchanged, windrow preserved |
| PIT-06 | Low | Implemented and verified | `src/farmbench/engine/waste-system.ts` — `defaultWasteDutyForState`, `MANURE_STORAGE_DUTY_FILL_PCT`; `src/farmbench/tools/registry/operations.ts` publishes `defaultDuty` + `dutyRegulations` and uses the state-derived duty when `duty` is omitted | `manure-pit.test.ts` PIT-06: full pit → `get_waste_status` lists `manure_storage` duty/cost and default; `collect_waste` charges `manure_storage`; clean state defaults `container_return`; unknown duty `VALIDATION_ERROR` |
| PIT-07 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts` — `calibratedSpecies` delegates to `normalizeCalibratedSpeciesId` which maps `feedlot → beef_feedlot` (`src/farmbench/engine/calibrated-livestock.ts`) | `manure-pit.test.ts` PIT-07: 100 feedlot = 2,000 kg/day; swine = 150; beef cow-calf = 2,500 |
| PIT-08 | Low | Implemented and verified | `src/farmbench/tools/registry-types.ts` — `facility_id`/`windrow_id`/`capacity_kg`/`feedstock_kg`/`distance_km` aliases; `registry.ts` `aliasExpandedSchema` expands them into the closed validation schema | `manure-pit.test.ts` PIT-08: dispatch accepts `facility_id`/`capacity_kg`; undeclared key `VALIDATION_ERROR`; `tests/unit/tools/manure-schema-and-invariant.test.ts` (8 pass) |
| PIT-09 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts` — `repairManureFacility`; `src/farmbench/tools/registry/manure-storage.ts` — `repair` action | `manure-pit.test.ts` PIT-09: repair restores condition 100, debits bounded cost once; repeat is `ALREADY_CONTAINED` |
| PIT-10 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` — `REQUIRED_TOOL_ARGS.apply_manure` groups | `manure-pit.test.ts` PIT-10: empty `apply_manure` → `VALIDATION_ERROR` at the boundary |
| PIT-11 | Low | Implemented and verified | `src/farmbench/engine/waste-system.ts` — `advanceWasteNightTick` charges the derived duty once per due ordinal via `chargeWasteDuty` | `manure-pit.test.ts` PIT-11: missed pickup posts one fine + notice, repeat Night does not recharge |

### Intentional behaviour changes

- `apply_manure` now requires a serviceable fertilize-capable spreader (fails open when no catalog is supplied) and debits a spread cost; `applyFinishedCompost` refuses a same-field/same-day second windrow (`PRECONDITION_FAILED`) instead of applying free nutrients.
- `sweepMmpDeadlines` now fines an applicable farm whose initial MMP is unfiled after day 90 (`MMP_INITIAL_FILING_OVERDUE`), and `get_mmp_status.facilities` includes registered storage facilities.
- `collect_waste`/waste Night tick now default the duty from persisted state (`manure_storage` for ≥90% fill) and charge a missed-pickup duty once per due event.
- `manage_manure` gains `repair`; the closed schema's validation view accepts the snake_case aliases the handler always read.
- Audit arithmetic correction: the storage AU conversion divides by `MANURE_STORAGE_DESIGN_DAYS = 180`, so capacity AU is `capacityKg / 4500` (13,000 kg ≈ 2.89 AU, not 520 AU). The CPA threshold on storage capacity alone is ≈2,250,000 kg.

### Remaining blockers

None. (Unrelated shared-tree note: `tests/unit/manure-fixes-gates.test.ts` has two pre-existing failures from the livestock housing-cap invariant on a 100-head dairy fixture; not caused by and not part of this report's findings.)
