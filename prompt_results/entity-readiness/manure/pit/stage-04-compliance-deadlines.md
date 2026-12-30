# Stage 4 — Compliance and deadlines

## Scope

Verify `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25,000` and `manureManagementAnnualFeeCents` gate a pit over the threshold, and that a missed deadline produces a specific, dated, non-destructive penalty with a valid enabling tool.

## Evidence matrix

| Gate | Trace |
|---|---|
| Threshold / AU derivation | `mmpApplicable(au) = au > 500`; `manureStorageAnimalUnits` converts registered capacity by `1 / beef_cow_calf.manureKgPerHeadPerDay` (= 1/25 AU per kg), so **any pit of 12,501 kg or more** is over the threshold regardless of the herd. `effectiveAnimalUnits = max(catalog+storage design AU, live herd AU)` (`source-verified`). |
| Fees | `manureManagementStatus` sets `initialFilingFeeQuoteCents = 25,000` when required and unpaid; `manureManagementAnnualFeeCents` = `min(50,000, max(1,500, round(au × 15)))`; construction permit adds 25,000¢ at ≥1,000 AU. `fileManureManagementPlan` collects `25,000 + constructionPermitFeeQuoteCents` on the initial filing and `annualFeeDueCents` on an annual update (`source-verified`). |
| Filing workflow | `file_report` (`report_type=mmp|mmp_initial|mmp_annual_update`) → `fileManureManagementPlan`: refuses below threshold (`PREREQUISITE`), refuses annual before initial, refuses duplicate initial with `ALREADY_FILED`, requires cash, posts `professional_fees` debit / `cash` credit, stamps `initialFiledAt`, `anniversaryDayOfCropYear`, `anniversaryMonth`, filings and `recordsRetainedThroughYearIndex` (`source-verified`). |
| Deadline sweep | `sweepMmpDeadlines` (Night, via `settlementSweepsNight` in `lending-night.ts`) reads `mmpCadenceWindow(plan, clock, 30)`, and for each `overdueYear` unpaid past the 30-day grace posts `min(45,000, round(annualFee × 0.1))` to `fines`, stamps `mmp_penalized:<year>`, appends `MMP_ANNUAL_UPDATE_LATE` and applies −2 regulator reputation (`source-verified`). `noticeEnablingTool` maps `MMP_ANNUAL_UPDATE_LATE` → `file_report` (`source-verified`). |
| Readout | `get_mmp_status` publishes `mmpRequired`, `effectiveAnimalUnits`, `initialFilingStatus`, `initialFilingFeeQuoteCents`, `annualFeeQuoteCents`, `annualFeeDueCents`, `annualFeeDueYearIndices`, `annualUpdateStatus`, `constructionPermitReviewRequired`, `constructionPermitFeeQuoteCents`, `annualUpdateCadence`, and `facilityWarnings` (`source-verified`). |
| Live cadence authority | `mmpCadenceStatus` is called by `manureManagementStatus`; `mmpCadenceView` is called by `manureAlerts`, `manage_manure status` and `manureReadinessObservation` (`source-verified`). |
| Persisted state | `extendedSystems.compliance.manureManagementPlan` (`initialFiledAt`, `anniversaryDayOfCropYear`, `anniversaryMonth`, `lastAnnualFeePaidYearIndex`, `filings[]`); `programsState.applications` penalty markers; `programsState.funds`; notices (`source-verified`). |
| Invariants | `assertManureManagementPlanState` validates clock stamps, fee paid only with filing, retention year, and filing ordering (`src/farmbench/engine/state/manure-invariants.ts`). |
| Observation / alert | `complianceRequirements` emits `mmp:annual_update` rows with `dueDay`, `status`, `enablingTool: file_report`, `evidenceRequired` and `recordId`; `manureAlerts` emits `manure:mmp_overdue` with year list and penalty; `get_mmp_status` reports `required_not_filed` when an initial filing is owed (`source-verified`). |
| Ledger / NAV | Filing fee posts `professional_fees` debit / `cash` credit; late penalty posts `fines`; `complianceLiabilityNavValueCents` carries the retained filing fee exposure for the retention window (`source-verified`). |
| Waste duty obligations (pit-adjacent) | `WASTE_DUTY_REGULATIONS.manure_storage` (8,000¢ cost) exists; `wasteCollectionDue` and `get_waste_status` disclose the persisted pickup authority; `advanceWasteNightTick` emits a dated `COLLECTION_MISSED` notice with `enablingTool: collect_waste` but **no cash penalty** (PIT-11); `advanceWasteNightTick` also samples dead-stock and uncontained-spill duties and charges sampled duties once per day (`source-verified`). |
| Evidence class | `source-verified`; `tests/manure-compliance.test.ts` and `tests/unit/engine/manure-storage.test.ts` are `committed-artifact`, not executed. |

## Trace

- **Public tools/actions:** `get_mmp_status`, `file_report` (`report_type=mmp|mmp_initial|mmp_annual_update|construction_review`), `get_waste_status`, `collect_waste`, `get_notices`.
- **Availability:** all phase `*` except `file_report` and `collect_waste` (`M/A/E`).
- **Handlers:** `complianceToolEntries` (`fileManureManagementPlan`, `get_mmp_status`); `operationsToolEntries` (`collect_waste`, `get_waste_status`).
- **Engine mutations:** `fileManureManagementPlan`; `sweepMmpDeadlines`; `advanceWasteNightTick`.
- **Night caller:** `settlementSweepsNight` → `sweepMmpDeadlines` (financed tail); `advanceWasteNightTick` inside `lending-night.ts`.
- **Persisted state:** `compliance.manureManagementPlan`, `programsState.applications`, `notices`, `ledger`, `finance.cashCents`.
- **Invariant:** `assertManureManagementPlanState`; ledger balance invariant.
- **Observation / alert:** `complianceRequirements`; `manureAlerts`; `get_mmp_status`; `get_waste_status.nightSweep`.
- **Ledger / NAV:** `professional_fees`, `fines`, `cash`; `complianceLiabilityNavValueCents`.
- **Exact symbols:** `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_CENTS_PER_AU`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS`, `manureManagementAnnualFeeCents`, `manureManagementStatus`, `mmpCadenceStatus`, `mmpCadenceWindow`, `manureStorageAnimalUnits`, `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `MMP_ANNUAL_UPDATE_GRACE_DAYS`, `complianceRequirements`, `WASTE_DUTY_REGULATIONS`, `wasteCollectionDue`, `advanceWasteNightTick`.
- **Evidence class:** `source-verified`.

## Findings touching this stage

- **PIT-01 (High):** no initial-MMP deadline or penalty; `sweepMmpDeadlines` returns early when no plan exists and `complianceRequirements` only emits MMP rows after a plan exists. A >500 AU pit can stay `required_not_filed` all season at no cost.
- **PIT-02 (Medium):** `mmpCadenceWindow` begins due years at `initialFiledAt.yearIndex + 1`; with the standard starting state and a year-0 filing, no annual fee or late penalty can become due inside the 365-day scored horizon.
- **PIT-11 (Low):** missed waste collection produces only a notice, not a priced penalty.
- **PIT-06 (Low):** `get_waste_status` does not expose the duty/regulation set and `collect_waste` defaults to `container_return`, so `manure_storage` is charged only when the caller names it or inspection samples it.

## Verdict

**Partially functional** — initial fee gate, filing and annual-update penalty machinery are live, but the initial-filing deadline is unenforced and the annual fee/penalty cannot fire inside one 365-day run.
