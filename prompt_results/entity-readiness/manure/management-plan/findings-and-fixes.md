# Findings and fixes — manure management plan (MMP)

Re-derived from current source on 2026-12-29. Evidence classes: `source-verified` unless stated. No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint) · **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) · **Low** (localized schema/document/helper drift).

## Critical

None found. The mass ledger, `storageDrawn` record flag, settled-lot marker, MMP fee/marker paths and Night fine markers block double credit and state corruption in the audited paths.

## High

### MMP-01 — A required initial MMP filing has no deadline and no penalty

- **Evidence:** `source-verified`. `sweepMmpDeadlines` returns immediately when `plan.initialFiledAt === undefined` (`src/farmbench/engine/compliance.ts:690-697`). `manureManagementStatus` only reports `initialFilingStatus: 'required_not_filed'` (`src/farmbench/engine/manure-management.ts:263`), `complianceRequirements` emits no row for an unfiled plan (`compliance.ts:1049` requires `plan?.initialFiledAt !== undefined`), and no notice is emitted. An operation above 500 AU can stay unfiled for all 365 days at zero cost.
- **Fix:** add a named `MMP_INITIAL_FILING_DUE_DAYS` constant and an applicability-derived `engine-manure-plan` sweep in `sweepMmpDeadlines` (or a new `sweepMmpInitialFiling` called from `settlementSweepsNight`) that derives `mmpRequired` from persisted catalogue facility capacity + `manureStorageAnimalUnits` + live herd AU and, past the due day with no filing, posts a one-time dated penalty via `postLedgerEntry` (`fines`/`cash`) with a `MMP_INITIAL_FILING_LATE` notice and a `mmp_initial_penalized` marker. Add `check: 'mmp:initial_filing'` to `complianceRequirements` with `enablingTool: 'file_report'`.
- **Positive regression:** build a 3,000 kg pit (520 AU), advance past the due day without filing → exactly one dated fine and one `MMP_INITIAL_FILING_LATE` notice mapped to `file_report`; the next Night does not re-charge.
- **Negative regression:** file `report_type=mmp` before the due day → no penalty ever posts; the 25,000¢ initial fee posts once and `initialFilingStatus` becomes `'filed'`.

### MMP-02 — MMP annual-update deadline and late penalty are unreachable inside a 365-day year-0 season

- **Evidence:** `source-verified`. `mmpCadenceWindow` (`src/farmbench/engine/manure-management.ts:98`) starts `dueYears` at `filedAt.yearIndex + 1` and ends at `clock.yearIndex`. A standard run starts at `yearIndex 0` and ends at day 365 without ever reaching `yearIndex 1`, so `manureManagementAnnualFeeDueYears` (`:344`) and `mmpCadenceView` (`manure-storage.ts:1283`) always return empty due years; `sweepMmpDeadlines` never sees an `overdueYears` entry.
- **Fix:** either (a) allow a seeded scenario to carry a prior-year `manureManagementPlan` and relax `assertManureManagementPlanState` to accept `initialFiledAt.yearIndex === -1` while keeping `recordsRetainedThroughYearIndex` in range, or (b) add a published `mmpFirstAnniversaryDay` hook that makes the first anniversary evaluable inside year 0, or (c) if the first-year cadence stays out of scope, label it honestly in `manureManagementStatus.annualUpdateEnforcement`.
- **Positive regression:** seed a plan filed in year −1 with anniversary inside the horizon; `annualFeeDueYearIndices` contains `0`; missing the update past `MMP_ANNUAL_UPDATE_GRACE_DAYS` posts the 10 % penalty once with `MMP_ANNUAL_UPDATE_LATE`.
- **Negative regression:** file the annual update on/before the anniversary → no penalty and `lastAnnualFeePaidYearIndex` advances by one.

### MMP-03 — A second cured compost windrow applied to the same field on the same day bypasses the amendment charge

- **Evidence:** `source-verified`. `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:253`) returns `{ ok: true, state, data: { costCents: 0 } }` when a same-day `compost` record already exists. `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:1000`) only checks `applied.ok`, then proceeds to add that windrow's N/P/K to `field.soil` and removes the windrow.
- **Fix:** have `applySoilAmendment` return an `applied: boolean` (false on the idempotent hit) and have `applyFinishedCompost` return `{ ok: false, code: 'ALREADY_APPLIED' }` and leave the windrow un-consumed when `applied.applied === false`.
- **Positive regression:** apply two cured windrows to the same field on the same day → first applies and charges, second returns `ALREADY_APPLIED`, no soil delta and the second windrow remains.
- **Negative regression:** two cured windrows to two different fields on the same day each charge and apply; re-applying the same windrow returns `NOT_FOUND`.

### MMP-04 — Already-paid MMP filing fees are counted as NAV liabilities for the retention window

- **Evidence:** `source-verified` (pre-existing caveat, still open). `complianceLiabilityNavValueCents` (`src/farmbench/engine/scoring-nav-helpers.ts:72`) sums `filing.feeCents` for every filing whose `recordsRetainedThroughYearIndex >= clock.yearIndex`, and `obligations = outstandingObligationsCents + complianceLiabilityNavCents` (`src/farmbench/engine/scoring.ts:940-942`). The fee was already paid in cash at filing (`professional_fees` debit / `cash` credit), so a paid 25,000¢ filing depresses NAV for five years and a second year double-counts.
- **Fix:** decide the policy. If the record-retention cost is real, publish a separate, non-cash *retention provision* constant rather than reusing the paid fee, or subtract `initialFeePaid`/filed fees from the liability; otherwise drop `complianceLiabilityNavCents` from `obligations` and keep the audit bucket as `0`/memo. `MMP_RECORD_RETENTION_YEARS` is already shared by the handler and invariant.
- **Positive regression:** file an initial MMP and pay 25,000¢ → NAV `obligations` does not grow by 25,000¢; the audit bucket equals the intended retention provision (0 if none).
- **Negative regression:** a filing recorded as paid never reduces NAV twice on the next tick; a year-2 filing never re-adds last year's fee.

## Medium

### MMP-05 — `manage_manure action=dispose` is rejected by invariants once windrows or overflow marks exist

- **Evidence:** `source-verified`. The `dispose` branch (`src/farmbench/tools/registry/manure-storage.ts:345`) removes the facility from `manureStorage.facilities` but leaves `extendedSystems.manureOverflowMarks` and any `windrows[].facilityId` pointing at it. `assertManureStorageState` (`src/farmbench/engine/state/invariants-extra.ts:1543,1579`) requires overflow marks and windrow `facilityId`s to name live facilities, so the dispatcher (`dispatcher.ts:1662`) rejects the call with `VALIDATION_ERROR` / `INVARIANT_VIOLATION` and nothing is committed.
- **Fix:** in the `dispose` branch, reject with `PRECONDITION_FAILED` and an `enablingTool` when a windrow references the facility; when the facility is removed, filter its id out of `extendedSystems.manureOverflowMarks`.
- **Positive regression:** build + apply a windrow, haul to 0, dispose the empty facility → `OK`, no overflow mark, invariants pass.
- **Negative regression:** build a windrow and immediately call dispose → `PRECONDITION_FAILED`, state unchanged.

### MMP-06 — `get_mmp_status.facilities` omits registered storage facilities

- **Evidence:** `source-verified`. `manureManagementStatus` (`src/farmbench/engine/manure-management.ts:204`) adds `manureStorageAnimalUnits(state)` to `animalUnitCapacity` but builds `facilities` only from catalogue `manureFacilities` and `housings`. A registered 25,000 kg lagoon raises `effectiveAnimalUnits` to 1,000 while `facilities` is empty and `applicationRules.planRequired.facilityRead` reports `not_exposed_barn_card_only`.
- **Fix:** append the `extendedSystems.manureStorage.facilities` rows (id/kind/capacityKg/`contributingAu`) to the returned `facilities` (or a sibling `storageFacilities`).
- **Positive regression:** register a 25,000 kg lagoon → `get_mmp_status.facilities` includes it with `contributingAu: 1000`.
- **Negative regression:** with no storage seam, `facilities` contains only catalogue entries.

### MMP-07 — Land application has no spread work order and no spreader-capacity gate

- **Evidence:** `source-verified`. `applyManure` (`src/farmbench/tools/registry/manure.ts`) mutates field soil synchronously with no machine/implement binding and no work order; its result states `laborMachineryAndSpreadingCost: 'not_modeled'`. No `spreader` capability check exists in the `apply_manure` path, so the prompt's "insufficient spreader capacity" failure mode has no code path.
- **Fix:** create a spread work order through the scheduler binding a spreader (as lime/fertilizer orders do) or add a state-derived spreader check to `apply_manure` (reject `PREREQUISITE`/`CAPACITY_EXCEEDED` naming `buy_machine`/`configure_machine`) and post a spreading cost via `postLedgerEntry`; publish the result in `applicationRules`.
- **Positive regression:** with a bound spreader and capacity, a manure application succeeds and debits the spread cost.
- **Negative regression:** without a spreader, the call is rejected with an enabling tool and no soil/cash change.

### MMP-08 — On-farm compost is charged the commercial per-acre compost price

- **Evidence:** `source-verified`. `applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)` (`manure-storage.ts:1000`) with no options, so `amendmentPriceCentsPerAcre` reads the shipped `soil_amendment.json` price of 4,200¢/acre and `cashCostCents = max(1, round(field.acres × 4,200))` (`soil-amendments.ts:259`). For the 40-acre opening field that is 168,000¢ ($1,680) for a windrow already produced on farm, unrelated to the kg applied.
- **Fix:** allow a zero-material-cost / spreading-cost path in `applySoilAmendment` (e.g. an `options.materialPaid: true` or a `spreadCostCentsPerAcre`), and price `applyFinishedCompost` at a published spreading cost (or 0) rather than the commercial compost purchase price.
- **Positive regression:** apply a cured windrow of 300 kg → charge is a published spreading cost, not 4,200¢ × acres.
- **Negative regression:** direct `apply_soil_amendment` purchase still charges the catalogue price in full.

### MMP-09 — Stored facility mass cannot be spread through `apply_manure` after the herd pool empties

- **Evidence:** `source-verified`. `applyManure` validates `manureKg > availableManureKg` against `herd.manureKg` (`registry/manure.ts:254-257`) before any `drawManureFromStorage`. When the herd is sold the storage can still hold mass that can only be hauled or composted.
- **Fix:** compute availability from `herd.manureKg + facility.levelKg` and let `drawManureFromStorage` cover the remainder (recording the source), or document and expose a storage-spread path.
- **Positive regression:** empty the herd pool, keep 500 kg in storage, `apply_manure` succeeds and reduces `levelKg`/`massLedger.appliedKg` once.
- **Negative regression:** request more than pool + storage → `INSUFFICIENT_INVENTORY`, no state change.

### MMP-10 — The waste Night sweep is a no-op until a `waste` seam exists

- **Evidence:** `source-verified`. `advanceWasteNightTick` returns immediately when `state.extendedSystems?.waste === undefined` (`src/farmbench/engine/waste-system.ts:491`). The canonical opening seeds only `extendedSystems.wellbeing` (`src/farmbench/engine/scenario.ts:795-803`). `get_waste_status` still reports `due: true` from the published 7-day interval (`operations.ts:139`), but the missed-collection notice, spilling accrual, notice fine and seeded inspection cannot fire until `collect_waste` or `record_spill` first creates the seam.
- **Fix:** seed an initial `waste` seam (with a schedule/last-collection day) for regimes that own a waste duty, or make `advanceWasteNightTick` derive the due schedule from the published interval when `waste` is absent and create the seam on first miss.
- **Positive regression:** from a fresh opening, advance past the published interval → one `COLLECTION_MISSED` notice and `get_waste_status.nightSweep.due` true.
- **Negative regression:** a just-collected day produces no notice; a second night does not duplicate it.

### MMP-11 — A plan with no filing record silently zeroes its overdue penalty and alert

- **Evidence:** `source-verified`. `mmpCadenceView` (`manure-storage.ts:1303`) and `sweepMmpDeadlines` (`compliance.ts:707`) read capacity from `plan.filings[last]?.animalUnitCapacity ?? 0`. If a state has `initialFiledAt`/`anniversaryDayOfCropYear` but no `filings` row (legacy/seeded), `perYearPenalty = 0`; `annualUpdateDue` is true while `overduePenaltyCents` is 0, and `manureAlerts` (gated on `overduePenaltyCents > 0`) stays silent.
- **Fix:** derive capacity from `plan.filings[last] ?? status.effectiveAnimalUnits` (or a persisted effective-AU stamp) and alert whenever `annualUpdateOverdue` is true, independent of penalty cents.
- **Positive regression:** an overdue plan with no filings array still produces a dated penalty and a `manure:mmp_overdue` alert mapped to `file_report`.
- **Negative regression:** a paid, current plan stays silent.

## Low

### MMP-12 — The prompt's table premise does not match the code

- **Evidence:** `source-verified`. `MANURE_STORAGE_KINDS` = `pit|lagoon|stockpile` (`manure-storage.ts:87`); `WASTE_DUTY_REGULATIONS` = the eleven waste duties (`waste-system.ts:814`, only `manure_storage` referencing `nutrient_management_plan`); `MANURE_PROFILE_BANDS` = four nutrient profiles (`manure-application.ts:38`). The MMP (25,000¢ / 15¢ per AU / `MMP_RECORD_RETENTION_YEARS = 5`) lives in `manure-management.ts`.
- **Fix:** correct `prompts/plan-prompt/manure-05-manure-management-plan.md` stage 1 to cite `manure-management.ts#MMP_CALIBRATED_FRAMEWORK`, `manureManagementStatus` and the `manureManagementPlan` state seam instead of the storage/duty/profile tables.
- **Positive regression:** the prompt's named anchors all resolve to MMP symbols in `manure-management.ts`.
- **Negative regression:** no claim that a storage kind or waste duty carries the 25,000¢/15¢ schedule.

### MMP-13 — `manure` active domain is inert

- **Evidence:** `source-verified`. `activeDomains` adds `'manure'` only when `manureManagementPlan.initialFiledAt` is set (`src/farmbench/engine/active-domains.ts:25-30`), but no tool sets `prerequisite: 'manure'` and no registry predicate calls `hasDomain(state, 'manure')`.
- **Fix:** either gate manure tools on `hasDomain(state, 'manure')` or delete the domain row / document it as a capability signal only.
- **Positive regression:** `availableToolsForState` behavior for `manage_manure` is unchanged whether or not the domain flag is set (if kept as a signal).
- **Negative regression:** a tool that requires the domain fails closed when the MMP is not filed (if gated).

### MMP-14 — Feedlot daily-manure estimator falls back to the beef-cow baseline

- **Evidence:** `source-verified`. `calibratedSpecies` (`manure-storage.ts:310`) maps layer/broiler/sheep/swine/guardian_dog and falls through to `beef_cow_calf` (25 kg/head/day) for `feedlot`, while the catalogue and settled herd pool use 20 kg/head/day.
- **Fix:** add `if (speciesId === 'feedlot') return 'beef_feedlot';` (and any other missing calibrated species) to `calibratedSpecies`.
- **Positive regression:** 100 feedlot head → `dailyManureKg` = 2,000 kg.
- **Negative regression:** 100 layers → 2.5 kg; 100 swine → 150 kg.

### MMP-15 — `manage_manure action=register` drops the paid cost receipt

- **Evidence:** `source-verified`. The handler returns `{ facilityId }` on success (`registry/manure-storage.ts:200`) while `registerManureFacility` returns `data.costCents` (`manure-storage.ts:354`).
- **Fix:** forward `costCents` in the tool data payload.
- **Positive regression:** register returns `costCents` equal to `manureFacilityRegistrationCostCents(kind, capacityKg)`.
- **Negative regression:** a rejected registration returns no cost receipt and no ledger change.

### MMP-16 — `apply_manure` declares no required-argument groups

- **Evidence:** `source-verified`. `apply_manure` has no `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` entry (`src/farmbench/tools/registry.ts`), while its handler needs `herd_id`, `field_id`, `manure_kg`, `application_method`; an empty call returns `UNKNOWN_FIELD`/`UNKNOWN_ID` rather than a boundary `VALIDATION_ERROR` naming the missing group.
- **Fix:** add `apply_manure: [['fieldId','field_id'],['herdId','herd_id'],['manureKg','manure_kg'],['applicationMethod','application_method']]` to `REQUIRED_TOOL_ARGS`.
- **Positive regression:** an empty `apply_manure` returns a boundary `VALIDATION_ERROR` naming the first missing group.
- **Negative regression:** a fully specified valid call still succeeds.

### MMP-17 — Facility condition decays with no repair path or alert

- **Evidence:** `source-verified`. `structuresWearNight` lowers `conditionPct` by 0.5 on `day % 30 === 0` and `manureFacilityNavValueCents` prices NAV at `cost × condition / 100`; no tool restores condition and `manureAlerts` never reports it.
- **Fix:** expose a bounded `repair` action on `manage_manure` (or link to `repair_infrastructure_asset`) priced via `postLedgerEntry`, and surface a low-condition alert with its enabling tool.
- **Positive regression:** repair restores condition toward 100 and debits one bounded cost.
- **Negative regression:** with insufficient cash repair returns `INSUFFICIENT_FUNDS` with state unchanged.

### MMP-18 — Two duplicate helpers have no callers

- **Evidence:** `source-verified`. `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`compliance.ts:632`) has no callers in `src/` (the enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold`); `mmpOverduePenaltyCents` (`manure-storage.ts:1356`) has no callers (the live readout is `mmpCadenceView(...).overduePenaltyCents`).
- **Fix:** make `mmpConstructionPermitRequired` read `CONSTRUCTION_REVIEW_AU_THRESHOLD` (single authority) and either delete `mmpOverduePenaltyCents` or annotate it as a thin wrapper call.
- **Positive regression:** a test asserts both values share one source and `mmpConstructionPermitRequired(999) === false`, `(1000) === true`.
- **Negative regression:** `mmpCadenceView().overduePenaltyCents` still matches `mmpOverduePenaltyCents`.

## Summary

| ID | Severity | Area | Status in current source |
|---|---|---|---|
| MMP-01 | High | Initial filing deadline | no deadline/penalty |
| MMP-02 | High | Annual cadence | unreachable in year 0 |
| MMP-03 | High | Compost charge | same-day second windrow bypasses charge |
| MMP-04 | High | NAV | paid fees double-counted for 5 years |
| MMP-05 | Medium | Disposal | invariants reject dispose with windrow/overflow mark |
| MMP-06 | Medium | Status read | storage facilities omitted from `facilities` |
| MMP-07 | Medium | Land application | no work order / spreader gate |
| MMP-08 | Medium | Compost economics | commercial per-acre price charged |
| MMP-09 | Medium | Land application | stored mass stranded when herd pool empty |
| MMP-10 | Medium | Waste Night | no-op without `waste` seam |
| MMP-11 | Medium | Cadence | no filing record zeroes penalty/alert |
| MMP-12 | Low | Prompt premise | storage/duty/profile tables do not carry MMP |
| MMP-13 | Low | Active domains | `manure` domain inert |
| MMP-14 | Low | Estimator | feedlot fallback baseline |
| MMP-15 | Low | Receipt | registration cost omitted |
| MMP-16 | Low | Schema boundary | missing required-arg groups |
| MMP-17 | Low | Condition | decay has no repair path/alert |
| MMP-18 | Low | Dead helper | two zero-caller duplicates |

---

## Implementation status (post-remediation)

All findings below were re-checked against the current working tree and are now implemented. Targeted regression tests were run for each; no full-suite, golden regeneration or live-provider run was performed.

| ID | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| MMP-01 | High | Implemented and verified | `src/farmbench/engine/compliance.ts#sweepUnfiledMmpInitial`, `#MMP_INITIAL_FILING_DEADLINE_DAY`, `#MMP_INITIAL_PENALTY_PREFIX`, `#complianceRequirements` (`mmp:initial_filing` row); `src/farmbench/engine/observe-alerts.ts` (`MMP_INITIAL_FILING_OVERDUE → file_report`); `src/farmbench/tools/registry/compliance.ts` (catalog pass-through) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-01), `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-08), `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` (F-04) |
| MMP-02 | High | Implemented and verified | `src/farmbench/engine/scenario.ts` (`StartingStateOptions.manureManagementPlan` prior-year seed), `src/farmbench/engine/state/manure-invariants.ts` (`yearIndex >= -1`) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-02), `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` (F-13) |
| MMP-03 | High | Implemented and verified | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` (`idempotent` flag), `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (`PRECONDITION_FAILED` on same-day repeat, windrow preserved) | `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-03) |
| MMP-04 | High | Implemented and verified | `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents` (only unpaid retained filings contribute; paid fees are already out of cash) | `tests/unit/engine/finaleng-nav-buckets.test.ts`, `tests/unit/final-cross-invariants-nav.test.ts` |
| MMP-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` `dispose` branch (rejects referenced facility with `PRECONDITION_FAILED`; clears `manureOverflowMarks`) | `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` (F-05), `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-02) |
| MMP-06 | Medium | Implemented and verified | `src/farmbench/engine/manure-management.ts#manureManagementStatus` (`storageFacilities` rows with `contributingAu`) | `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-12), `tests/unit/entity-readiness/manure-lagoon.test.ts` (LAG-04) |
| MMP-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure.ts#applyManure` (`hasFertilizeSpreader`, spread cost posting, spreader result block); `manage_manure action=apply` compositing gate | `tests/unit/entity-readiness/manure-lagoon.test.ts` (LAG-05), `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-09) |
| MMP-08 | Medium | Implemented and verified | `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (`costCentsOverride` priced per `finishedKg`; `COMPOST_APPLICATION_CENTS_PER_KG`) | `tests/unit/engine/compost-windrow-readiness.test.ts` (CW-06) |
| MMP-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure.ts#applyManure` (availability = herd pool + storage; `drawManureFromStorage` covers shortfall; `storageDrawn` record flag) | `tests/unit/entity-readiness/manure-lagoon.test.ts` (LAG-07) |
| MMP-10 | Medium | Implemented and verified | `src/farmbench/engine/scenario.ts` (seeded `extendedSystems.waste`), `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (published-interval first miss), `src/farmbench/tools/registry/operations.ts` (`nightSweep.due` derived from published interval) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-10), `tests/unit/waste-collection-year-aware.test.ts` |
| MMP-11 | Medium | Implemented and verified | `src/farmbench/engine/manure-storage.ts#mmpCadenceView` (`stateDerivedAnimalUnits` fallback), `#manureAlerts` (alerts whenever `annualUpdateOverdue`, and works without a storage seam); `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (capacity fallback) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-11) |
| MMP-12 | Low | Implemented and verified | `prompts/plan-prompt/manure-05-manure-management-plan.md` (stage 1 now cites `MMP_CALIBRATED_FRAMEWORK` / `manureManagementStatus` / `manureManagementPlan` seam; states the storage/waste/profile tables are separate authorities) | prompt read-back; symbols resolve in `manure-management.ts` |
| MMP-13 | Low | Implemented and verified | `src/farmbench/engine/active-domains.ts#enterpriseSeams` determines `manure`; the domain is a capability signal consumed by `activeDomains`, `domainCapabilityMap` and `profit-opportunities.ts#activeDomainLeverIds` and gates no tool | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-13) |
| MMP-14 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts#calibratedSpecies` → `normalizeCalibratedSpeciesId` (`feedlot → beef_feedlot`) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-14) |
| MMP-15 | Low | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` `register` forwards `result.data.costCents` | `tests/unit/entity-readiness/manure-lagoon.test.ts` (LAG-14) |
| MMP-16 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`apply_manure` groups) | `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-16), `tests/unit/entity-readiness/manure-lagoon.test.ts` (empty-call `VALIDATION_ERROR`) |
| MMP-17 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts#repairManureFacility` + `manage_manure action=repair`; `MANURE_FACILITY_LOW_CONDITION_PCT` and `manure:condition` alert in `manureAlerts` | `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` (F-10), `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-17) |
| MMP-18 | Low | Implemented and verified | `src/farmbench/engine/manure-management.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` is the single source read by `mmpConstructionPermitRequired`; `mmpOverduePenaltyCents` is now called by `src/farmbench/engine/observe.ts#manureReadinessObservation` | `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` (F-14), `tests/unit/entity-readiness/manure-management-plan.test.ts` (MMP-02) |

### Intentional behavior changes

- `complianceLiabilityNavValueCents` now reports only unpaid retained filing exposure (0 for a paid filing); previously it re-counted every paid filing fee for `MMP_RECORD_RETENTION_YEARS`. Two stale assertions encoding the old contract were updated to the corrected value, and an unpaid-filing case keeps the bucket live.
- `manureAlerts` no longer returns early when no storage seam exists; an overdue MMP cadence (or a filing-less plan) surfaces `manure:mmp_overdue`. It also emits `manure:condition:<id>` when a facility falls to `MANURE_FACILITY_LOW_CONDITION_PCT`.
- `advanceWasteNightTick` now enforces the first published collection interval from an untouched opening (one `COLLECTION_MISSED` notice + derived duty charge) instead of waiting for a manual `collect_waste`.
- `complianceRequirements` accepts an optional `AnimalCatalog` and emits an `mmp:initial_filing` row for an applicable unfiled farm.

### Golden/reference artifact impact

None of the touched golden/reference artifacts were regenerated. Because the waste Night pass, `manureAlerts` and the MMP requirement rows can add notices/charges on a long run, any committed long-horizon reference that pins exact notice or ledger hashes for a seed older than these fixes is stale and would need operator regeneration; this was not run here.
