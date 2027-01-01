# 04 Filings

Question: do `file_report`, `get_nmp_status`, `get_mmp_status` and
`get_upcoming_obligations` discover requirements, enforce the current clock,
price late penalties, handle annual revisions and MMP deadline sweeps, and post
once-only Night charges?

## Public surface

| Tool | Order / phase / domain | Registration | Notes |
|---|---|---|---|
| `file_report` | 34 / `M/A/E` / compliance | `complianceToolEntries` | dispatch by `report_type` |
| `get_nmp_status` | 40 / `*` / compliance | same | publishes `complianceRequirements(state)` |
| `get_mmp_status` | 41 / `*` / compliance | same | requires `context.catalog.animals` |
| `get_upcoming_obligations` | ~26.5 / `*` / finance | `financeToolEntries` | omits compliance filing deadlines (F-38-3) |

## Handler dispatch (`file_report`)

- `nmp` / `nutrient_management_plan` → `fileNutrientManagementPlan`: requires
  `answers.plannedNitrogenRatesLbAc` covering every farm field exactly; stores
  one plan per crop year (`ALREADY_FILED` on a repeat); synthetic, no cash
  posted; reports `thresholdEnforcement: 'disabled'`.
- `application_records` / `nitrogen_application_records` →
  `fileAnnualNitrogenApplicationRecords`: snapshots
  `nitrogenApplicationsForYear(state, year)`; rejects future/negative
  `year_index`; `ALREADY_FILED` when the latest filing matches current history.
  Otherwise appends a new revision (`revision = count + 1`, id
  `N-APPLICATIONS-<year>-<revision>`) — annual revisions are supported.
- `mmp` / `mmp_initial` / `mmp_annual_update` → `fileManureManagementPlan`:
  needs the animal catalog; refuses below the AU threshold; requires initial
  before annual and refuses a second initial (`ALREADY_FILED`); requires
  `status.annualFeeDueYearIndices` for an annual update; posts
  `feeCents` (`MMP_INITIAL_FILING_FEE_CENTS + constructionPermitFeeQuoteCents`
  or `annualFeeDueCents`) via one balanced `professional_fees`/`cash` ledger
  entry and updates `finance.cashCents`; sets
  `recordsRetainedThroughYearIndex = year + MMP_RECORD_RETENTION_YEARS`;
  records `lastAnnualFeePaidYearIndex = max(dueYearIndices)`.
- `construction_review` / `construction_review_passed` →
  `recordConstructionReview(applications, yearIndex)`; default current year;
  idempotent via `construction_review:<year>:passed`.
- Named requirement ids (`COMPLIANCE_FILING_REQUIREMENTS`: `acreage_report`,
  `insurance_sales_closing`, `prevented_planting_notice`, `application_records`,
  `movement_records`, `property_tax_installment_1`, `property_tax_installment_2`,
  `lease_notice`):
  - filing day is `state.clock.day` (never the caller's `filedDay`);
  - appends `filed:<id>:<day>`, plus the year-scoped
    `filed:<id>:<year>:<day>` for `acreage_report`, plus
    `applied:<id>:<applicationDay>` when the requirement has
    `dueDaysAfterApplication` and the caller supplies an application day;
  - returns `dueDay`, `evaluation` and `penaltyCents` from
    `evaluateComplianceFiling`; no cash is posted at filing time (the Night
    sweep posts the unpaid delta);
  - `MOVEMENT_RECORDS` note: `applicationDay` defaults to `filedDay` when the
    caller omits it (F-38-5).
- Anything else → `VALIDATION_ERROR` with `knownReportTypes`.
- There is a second, unreachable-by-dispatcher branch after the named
  requirement lookup that still prices a penalty from caller `daysLate`; it is
  dead because the same lookup returned early. (Low, dead code.)

## Night settlement and once-only posting

- `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`
  publishes eight rows. Penalties: acreage 2,500c/day cap 75,000c;
  application records 5,000c/day cap 100,000c; movement records 7,500c/day cap
  150,000c; property-tax installments 1,000c/day cap 25,000c (owned by the
  property-tax Night path); insurance sales closing / prevented planting /
  lease notice carry 0 daily penalty. `evaluateComplianceFiling` computes
  `state = upcoming|on_time|late|missing` and `penalty = min(cap, daysLate*daily)`.
- `src/farmbench/engine/compliance.ts#sweepComplianceFilings` is called from
  `src/farmbench/engine/finance/lending-night.ts` inside
  `settlementSweepsNight` (Night only). For each non-property-tax requirement:
  - skips unfiled dynamic requirements with no due day;
  - reads a cumulative `missing:<id>:<year>:<charged>` marker and posts only
    the delta to the target penalty (so an unfiled requirement accrues nightly
    up to the cap and a later filing is credited for what was already charged);
  - writes one `NOTICE-COMPLIANCE-*` notice (id includes the requirement, year
    and cumulative amount);
  - applies one regulator hit on the first charged night via
    `recordViolationReputation` (severe when the cap is reached);
  - honours the Night force-majeure waiver (extended deadline, waived penalty);
  - closes out with the `compliance_penalized:<id>:<year>` marker so a retry
    cannot double-post.
- `src/farmbench/engine/compliance.ts#auditComplianceFilings` runs once per
  year from day 330 (`FILING_AUDIT_DAY`) guarded by
  `compliance_audited:<year>`. It re-checks the latest annual nitrogen snapshot
  against current history; a mismatch posts 30 × daily penalty (capped at
  100,000c for `application_records`), a `COMPLIANCE_AUDIT_FINDING` notice and a
  regulator hit. No snapshot → no-op. A matching (including empty/empty)
  snapshot posts `COMPLIANCE_AUDIT_PASSED`.
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` runs from the same
  Night sweep: `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30`; a due year past grace posts
  `min(45,000, fee * 10%)` to `fines`/`cash` once under
  `mmp_penalized:<dueYear>`, with a `-2` regulator adjustment
  (`COUNTERPARTY.regulator`); construction review above
  `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000` AU is flagged and
  `CONSTRUCTION_REVIEW_PENALTY_CENTS = 25,000` is charged once.
- `static due days`: `insurance_sales_closing` uses
  `rmaDeadlineRunDay(RMA_DEADLINES.salesClosingDay)`; the rest are literals.

## Discovery / readouts

- `get_nmp_status` returns `requirements: complianceRequirements(state)` — a
  deduped, due-day-sorted list of `{kind, dueDay, status, enablingTool,
  evidenceRequired, recordId}` covering unfiled compliance filings,
  uninspected violations, certification applications, MMP cadence, labour
  filings and food-safety holds/withdrawals. Each row names its enabling tool.
  It also returns `annualApplicationRecordStatus`,
  `annualApplicationRecordRevision`, `annualApplicationRecordNeedsUpdate`,
  `annualNitrogenApplications` and the stored filing.
- `get_mmp_status` delegates to `manureManagementStatus`; throws/returns
  `VALIDATION_ERROR` when the animal catalog is unavailable.
- `get_upcoming_obligations` does **not** include compliance filing deadlines
  (F-38-3); `get_observation`'s named-deadline wall does (kind
  `compliance_filing`, enablingTool `file_report`, horizon
  `NAMED_DEADLINE_HORIZON_DAYS`).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: `file_report` dispatch + schema | `complianceToolEntries`; fallback keys include `report_type`, `applicationDay`, `year_index` | source-verified |
| Reachable: phase `M/A/E`, no prerequisite | `availableToolsForState` | source-verified |
| Executed: current-clock filing | `filedDay = state.clock.day`; year-scoped acreage key | source-verified |
| Executed: late penalty arithmetic | `evaluateComplianceFiling`, `compliancePenaltyCents` | source-verified |
| Effective: Night delta posting + once-only | `sweepComplianceFilings` cumulative marker + penalized marker | source-verified |
| Effective: annual audit once per year | `auditComplianceFilings` + `compliance_audited:<year>` | source-verified |
| Effective: MMP sweep once per due year | `sweepMmpDeadlines` + `mmp_penalized:<dueYear>` | source-verified |
| Effective: Night caller exists | `lending-night.ts#settlementSweepsNight` calls all three | source-verified |
| Observable: requirement discovery | `get_nmp_status.requirements` | source-verified |
| Observable: filing deadlines in `get_upcoming_obligations` | **absent** (F-38-3) | source-verified |
| Recoverable: rejection codes | `INSUFFICIENT_FUNDS`, `ALREADY_FILED`, `PREREQUISITE`, `VALIDATION_ERROR` | source-verified |
| Runtime behaviour | not re-probed | — |

## Stage verdict

**Functional for filings and sweeps** (multi-path discovered, clock-enforced,
penalties priced and posted once). Gaps: `get_upcoming_obligations` does not
list compliance deadlines (F-38-3), `movement_records` deadline input is
caller-supplied (F-38-5), and one dead penalty branch remains.

---

**Post-remediation (2026-12-31):** F-38-3 verified (compliance filing deadlines on `get_upcoming_obligations`); F-38-5 fixed — dynamic `movement_records` application day comes only from persisted movement state and a caller `applicationDay` cannot backdate it.
