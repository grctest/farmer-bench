# Stage 4 — Compliance and deadlines

**Outcome: Partially functional (source-only).** The MMP filing, annual-update penalty, 1,000 AU construction-review check and `file_report` enabling path are live in code; two gaps make the duty non-binding in practice: a required initial MMP filing has no deadline or penalty (LAG-02) and the annual fee cannot become due inside a single 365-day season (LAG-03). `get_mmp_status.facilities` also omits the lagoon (LAG-04).

## Constants

| Constant | Value | Symbol | Evidence |
|---|---|---|---|
| MMP applicability threshold | 500 AU | `MMP_ANIMAL_UNIT_THRESHOLD` (`src/farmbench/engine/manure-management.ts:17`) | `source-verified` |
| Initial filing fee | 25,000¢ | `MMP_INITIAL_FILING_FEE_CENTS` | `source-verified` |
| Annual fee rate / floors / cap | 15¢/AU, min 1,500¢, max 50,000¢ | `MMP_ANNUAL_FEE_CENTS_PER_AU`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS` | `source-verified` |
| Construction permit threshold / fee | 1,000 AU / 25,000¢ | `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold`, `.constructionPermitFeeCents` (`manure-management.ts:65–66`) | `source-verified` |
| Construction review grace | 90 days after initial filing | `sweepMmpDeadlines` (`src/farmbench/engine/compliance.ts`) | `source-verified` |
| Construction review overdue fine | 25,000¢, once ever | `CONSTRUCTION_REVIEW_PENALTY_CENTS` | `source-verified` |
| Annual-update grace | 30 days past anniversary | `MMP_ANNUAL_UPDATE_GRACE_DAYS` | `source-verified` |
| Late penalty | 10 % of fee, cap 45,000¢ | `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS` | `source-verified` |
| `CONSTRUCTION_REVIEW_AU_THRESHOLD` | 1,000 — **zero callers** | `src/farmbench/engine/compliance.ts:632` | `source-verified` |

`manureStorageAnimalUnits` maps design capacity to AU at `1 / 25 = 0.04 AU/kg` (`MANURE_STORAGE_AU_PER_KG_CAPACITY` derived from the beef baseline). A 25,000 kg lagoon = 1,000 AU → MMP required and construction review required; a 12,500 kg lagoon = 500 AU → not required (threshold uses `>`). `source-verified`.

## Trace

| Stage | Public surface | Predicate | Handler / caller | Mutation | Persisted state | Observation / alert | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_mmp_status` (`phase: '*'`, `domain: compliance`); `file_report` (`report_type: 'mmp' \| 'mmp_initial' \| 'mmp_annual_update' \| 'construction_review'`); `record_construction_review`; `get_nmp_status` pointer | `get_mmp_status` requires catalog `animals` (else `VALIDATION_ERROR`) | `manureManagementStatus(state, catalog.animals)`; `fileManureManagementPlan`; `recordConstructionReview` | writes `extendedSystems.compliance.manureManagementPlan` | `manureManagementPlan.filings[]`, `initialFiledAt`, `anniversaryDayOfCropYear`, `lastAnnualFeePaidYearIndex` | `annualUpdateCadence: mmpCadenceStatus(...)`; `constructionPermitReviewRequired`; `complianceNetwork` MMP lines | initial filing fee 25,000 + construction fee 25,000 = **50,000¢** debit `professional_fees` / credit `cash`; annual fee debit once per due year | `complianceToolEntries`, `financeFilingsToolEntries` | `source-verified` |
| Reachable | same | MMP required when `effectiveAnimalUnits = max(catalog + storage AU, herd AU) > 500` | `file_report report_type=mmp` auto-selects initial vs annual | initial rejects `annual_update` (`PREREQUISITE`), annual rejects when no due year (`PREREQUISITE`), initial twice → `ALREADY_FILED`; insufficient cash → `INSUFFICIENT_FUNDS` with `borrow_operating_line` | `assertManureManagementPlanState` validates filing history, dates and covered years | — | `fileManureManagementPlan` | `source-verified` |
| Executed | Night sweep | `sweepMmpDeadlines` called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:173`) | only runs when `manureManagementPlan.initialFiledAt` and `anniversaryDayOfCropYear` exist | iterates `mmpCadenceWindow(plan, clock, 30)` overdue years; posts penalty once per year (`mmp_penalized:<year>`); checks `mmpConstructionPermitRequired(latest filing animalUnitCapacity)` once per crop year (`construction_review_checked:<year>`) | `programsState.applications` markers `mmp_penalized:*`, `construction_review_checked:*`, `construction_review_penalized`, `construction_review:<year>:passed` | notices `MMP_ANNUAL_UPDATE_LATE`, `CONSTRUCTION_REVIEW_REQUIRED`, `CONSTRUCTION_REVIEW_OVERDUE` | penalties debit `fines` / credit `cash`; rep-2 regulator hit on MMP late | `sweepMmpDeadlines` | `source-verified` |
| Effective | — | — | — | notices dated `day`, `yearIndex`, `phase`; the construction-review notice fires once per year; the penalty is capped once ever; IDs are stable so a Night replay does not double-post | markers | `noticeEnablingTool`: `MMP_ANNUAL_UPDATE_LATE` → `file_report`, `CONSTRUCTION_REVIEW_REQUIRED`/`CONSTRUCTION_REVIEW_OVERDUE` → `file_report`; both resolvable by `file_report` | — | `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:5677–5681`) | `source-verified` |
| Observable | `get_mmp_status`, `get_observation.manureReadiness.mmp`, `manureAlerts` | — | — | — | — | status publishes `mmpRequired`, `initialFilingStatus`, `initialFilingFeeQuoteCents`, `annualFeeQuoteCents`, `annualFeeDueCents`, `annualFeeDueYearIndices`, `annualUpdateStatus`, `constructionPermitReviewRequired`, `constructionPermitFeeQuoteCents`, `facilityWarnings`; observation publishes `mmp.{planFiled, annualUpdateDue, annualUpdateOverdue, overduePenaltyCents, thresholdAu, enablingTool}`; alert `manure:mmp_overdue` (`enablingTool: 'file_report'`) | — | `manureManagementStatus`, `mmpCadenceView`, `manureAlerts` | `source-verified` |
| Settled | — | — | — | — | fees retained as `complianceLiabilityNavCents` for the 5-year retention window; removed afterward | — | NAV liability bucket `complianceLiabilityNavCents`; fees already paid in cash | `complianceLiabilityNavValueCents` (`src/farmbench/engine/scoring-nav-helpers.ts:72`) | `source-verified` |

## Deadlines that actually fire

- **Annual MMP update**: fires only when `filedAt.yearIndex + 1 ≤ clock.yearIndex`. In a standard year-0 run there is no such year, so no annual update or late penalty is reachable in one season (LAG-03). `source-verified`.
- **Construction review**: fires once per crop year for the first Night after a plan exists with `animalUnitCapacity ≥ 1,000`; notice at day 0–89 after filing, 25,000¢ penalty once at ≥ 90 days. It depends on a persisted MMP filing: an agent with a 1,000 AU lagoon that never files an MMP gets the applicability flag only from `get_mmp_status`, with **no Night notice or penalty** (LAG-02 extends to this: an unfiled plan has no deadline). `source-verified`.
- **Initial MMP filing**: no due day, no penalty, no notice — `sweepMmpDeadlines` returns immediately when `plan.initialFiledAt === undefined` (LAG-02). `source-verified`.

## Failure-mode checks

- Missed deadline penalty is dated (notice `day`/`yearIndex`/`phase`), non-destructive (cash only), and carries a specific notice code plus a live enabling tool (`file_report`). `source-verified`.
- Retry is idempotent: per-year markers stop double posting; `recordConstructionReview` dedupes by key and reports `alreadyRecorded`.
- A caller cannot backdate: `file_report` ignores `filedDay` (uses `state.clock.day`) and construction review uses `state.clock.yearIndex` unless an explicit `year_index` is supplied (which is bounded to a safe integer; a future year would not satisfy the sweep anyway).
