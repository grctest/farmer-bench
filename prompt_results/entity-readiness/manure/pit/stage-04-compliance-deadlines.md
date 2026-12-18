# Stage 4 — Compliance and deadlines (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `get_mmp_status` (read, phase `*`) and `file_report` (M/A/E) with `report_type=mmp|mmp_annual_update|mmp_initial|construction_review`; alerts name `file_report`. | `tools/registry/compliance.ts#get_mmp_status` `:777-798`, `#file_report` `:483-549`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` `:4512-4515`. | source-verified | Pass |
| Reachable | Filing requires a live animal catalog and `mmpRequired`; pit capacity feeds `manureStorageAnimalUnits` into the same AU authority. Below threshold the tool returns `PREREQUISITE` with `statusTool:'get_mmp_status'`. | `manure-management.ts#manureStorageAnimalUnits` `:45-56`, `#manureManagementStatus` `:204-325`; `compliance.ts#fileManureManagementPlan` `:70-89`. | source-verified | Pass |
| Effective | `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25_000`, `manureManagementAnnualFeeCents` = clamp(15c/AU, 1,500–50,000c). A >500-AU pit (capacity >12,500 kg at 0.04 AU/kg, cost >15,000c) triggers them. | `manure-management.ts:17-25`, `#manureManagementAnnualFeeCents` `:328-341`, `#MANURE_STORAGE_AU_PER_KG_CAPACITY` `:35-36`. | source-verified | Pass |
| Cadence authority | `mmpCadenceStatus` is the live filing-cadence authority used by `manureManagementStatus`; `mmpCadenceWindow` derives due/overdue years. | `manure-management.ts#mmpCadenceStatus` `:152-180`, `#mmpCadenceWindow` `:98-142`, call at `:269`; `lat.md` "Current implementation notes" (prompt) cross-checked. | source-verified | Pass |
| Executed / Night caller | `sweepMmpDeadlines` posts a 10%-of-fee late penalty capped at 45,000c once per due year and a construction-review penalty at ≥1,000 AU; called from the Night lending tail. | `compliance.ts#sweepMmpDeadlines` `:628-...` (`MMP_LATE_PENALTY_PCT` `:568`, cap `:571`, `CONSTRUCTION_REVIEW_AU_THRESHOLD` `:574`); `finance/lending-night.ts:126`. | source-verified | Pass |
| Specific, dated, non-destructive, actionable | Notice `MMP_ANNUAL_UPDATE_LATE` carries due year, penalty and date; `noticeEnablingTool` maps it to `file_report`; filing records a dated plan/fee and clears the requirement. | `compliance.ts:688-698`; `observe-alerts.ts:4513`; `compliance.ts#complianceRequirements` `:997-1010`; `compliance.ts#fileManureManagementPlan` `:186-220`. | source-verified | Pass |
| Ledger / NAV | Filing fee debits `professional_fees`, credits `cash`; late penalty debits `fines`, credits `cash`; retained filing fee is a bounded obligations NAV bucket until retention year passes. | `tools/registry/compliance.ts:209-216`; `compliance.ts:664-680`; `scoring-nav-helpers.ts#complianceLiabilityNavValueCents` `:64-74`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** `get_mmp_status` has no declared args (generated fallback read schema; `phase:'*'`). `file_report` accepts `report_type` (string aliases `reportType`, `report_type`), `year_index`/`yearIndex` for construction review; `phase:'M/A/E'`, `domain:'compliance'`. **source-verified.**
- **Registration / availability predicate.** Both are admitted registry entries; `file_report` MMP branch is catalog-dependent (`context.catalog.animals`) and returns `VALIDATION_ERROR` when absent. **source-verified.**
- **Handler.** `fileManureManagementPlan` (`:65-...`): computes `manureManagementStatus`, refuses below threshold, refuses annual before initial or when no fee due, computes `feeCents` (initial `25,000 + construction permit fee`; annual `status.annualFeeDueCents`), checks cash, writes a dated `ManureManagementPlanFiling` with `animalUnitCapacity = effectiveAnimalUnits`, `facilityInstanceIds` including storage facility ids, `manureApplicationRecordIds`, retention `yearIndex+5`, `submissionStatus:'simulation_recorded_unverified'`, posts the fee, stamps `initialFiledAt`/`anniversaryDayOfCropYear`/`lastAnnualFeePaidYearIndex`. `construction_review` branch records `construction_review:<year>:passed`. **source-verified.**
- **Engine mutation / Night caller.** `sweepMmpDeadlines` uses `mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS=30)`; per overdue year not already stamped `mmp_penalized:<year>`, posts penalty, emits `NOTICE-MMP-LATE-<dueYear>` (`MMP_ANNUAL_UPDATE_LATE`), applies −2 regulator reputation, and stamps the year once. Construction review at ≥1,000 AU checked once/year, penalised once (`CONSTRUCTION_REVIEW_PENALTY_CENTS=25,000`). Invoked at `finance/lending-night.ts:126`. **source-verified.**
- **Persisted state / invariants.** `extendedSystems.compliance.manureManagementPlan`, `programsState.applications` (penalty/construction stamps), ledger; `state/manure-invariants.ts#assertManureManagementPlanState` `:128-320` validates filing kind, dates, covered years, AU applicability, fee>0, retention and record references; called from `state/invariants.ts:675`. **source-verified.**
- **Observation / alert.** `get_mmp_status` returns full status incl. `annualFeeDueCents`, `annualUpdateStatus`, `constructionPermitReviewRequired`; `mmpCadenceView` (`manure-storage.ts:1290-1360`) publishes `overduePenaltyCents`, `penalizedUnpaidYears`; `manureAlerts` emits `manure:mmp_overdue` with `enablingTool:'file_report'` (`:1225-1244`); `buildObservation` publishes MMP cadence with `enablingTool:'get_mmp_status'` (`observe.ts:3857-3873`). **source-verified.**
- **Ledger / NAV settlement.** Fee and penalty postings are balanced; NAV carries the filing fee in obligations only while retained. Replay is idempotent via application stamps. **source-verified.**

## Verdict

**Pass.** Thresholds, fees, due dates, once-only penalties, actionable notices and durable filings are all live. (Economics of a specific pit year not established — see stage 9.) **source-verified.**

## Resolved since prior audit

Prior "cadence + penalty" row matches current source; the prompt's post-remediation note that `mmpCadenceStatus` is the live authority is confirmed at `manure-management.ts:152-180` and its call at `:269`. **historical** lead only.
