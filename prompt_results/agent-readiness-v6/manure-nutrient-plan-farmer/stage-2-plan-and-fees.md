# Stage 2 — Plan and fees

Goal: file the mandatory MMP, pay its modelled fees, record the construction review,
and distinguish it from the voluntary synthetic NMP.

## Tool and action surface (source-verified)

| Tool / action | Phase | Handler | Evidence |
|---|---|---|---|
| `file_report` `report_type=mmp` \| `manure_management_plan` | `M/A/E` | `compliance.ts#complianceToolEntries` → `fileManureManagementPlan(state,'auto',context)` | source-verified |
| `file_report` `report_type=mmp_initial` | `M/A/E` | same → `kind:'initial'` | source-verified |
| `file_report` `report_type=mmp_annual_update` | `M/A/E` | same → `kind:'annual_update'` | source-verified |
| `file_report` `report_type=construction_review` \| `construction_review_passed` | `M/A/E` | same entry → `recordConstructionReview(applications, yearIndex)` | source-verified |
| `file_report` `report_type=nmp` \| `nutrient_management_plan` | `M/A/E` | `fileNutrientManagementPlan` | source-verified |
| `file_report` `report_type=application_records` \| `nitrogen_application_records` | `M/A/E` | `fileAnnualNitrogenApplicationRecords` | source-verified |
| `get_nmp_status` | `*` | `compliance.ts` → `complianceRequirements(state)` | source-verified |
| `get_mmp_status` | `*` | `manureManagementStatus` (read-only) | source-verified |

`file_report` aliases: `report_type` / `reportType` both read; values lower-cased and
trimmed. Provider schema advertises `report_type`; `reportType` is reachable through the
domain migration validation set. `get_mmp_status` is explicitly read-only and charges
nothing.

## Fee arithmetic (source-verified)

`src/farmbench/engine/manure-management.ts`:

- `MMP_INITIAL_FILING_FEE_CENTS = 25_000` ($250).
- `manureManagementAnnualFeeCents(au) = min(50_000, max(1_500, round(au × 15)))`.
  `MMP_ANNUAL_FEE_MIN_CENTS = 1_500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50_000`,
  `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`.
- `mmpConstructionPermitFeeCents(au) = 25_000` when `au ≥ 1_000`, else 0.
- Initial filing fee = `25_000 + constructionPermitFeeQuoteCents`.
- Annual update fee = `annualFeeCents × annualFeeDueYearIndices.length` (arrears charged
  for every unpaid due year in one filing), and `lastAnnualFeePaidYearIndex` is set to
  `max(dueYearIndices)`.

`fileManureManagementPlan` refusal paths are specific and non-destructive:
`VALIDATION_ERROR` (no animal catalog / bad fee), `PREREQUISITE` (`mmp_required` false;
annual before initial; no annual fee due; legacy filing has no anniversary),
`ALREADY_FILED` (second initial), `INSUFFICIENT_FUNDS` with
`enablingTool: borrow_operating_line`. Rejections return the unchanged `state`.

On success the entry debits `professional_fees` and credits `cash` via
`postLedgerEntry`, recalculates `finance.cashCents` from the ledger, increments
`compliance.filings`, and persists `manureManagementPlan`:
`initialFiledAt = clock`, `anniversaryMonth = calendarMonthForCropYearDay(day)`,
`anniversaryDayOfCropYear = day`, `recordsRetainedThroughYearIndex = yearIndex + 5`,
`submissionStatus = 'simulation_recorded_unverified'`. Response publishes
`feeAssessment: 'provisional_unverified'` and `externalSubmission: 'not_performed'` —
the explicit simulation-only/no-external-submission status is present.

## Cadence and retention (source-verified)

- `mmpPIndexUpdateDue` / `mmpSoilTestDue`: 4-year intervals, called only from
  `mmpCadenceStatus` (via `manureManagementStatus.annualUpdateCadence`); informational,
  not enforced by a Night sweep. Within a 1-year horizon both are always false.
- `mmpSoilSamplesRequired(acres) = ceil(acres / 10)`: informational.
- `mmpAnniversaryMonthDue`: informational; tells whether the day is in the anniversary month.
- `MMP_RECORD_RETENTION_YEARS = 5`, persisted on the filing as
  `recordsRetainedThroughYearIndex`. `complianceLiabilityNavValueCents`
  (`scoring-nav-helpers.ts`) keeps the paid fee as a NAV liability while the retention
  stamp is live and drops it after.
- `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement = 'disabled'` and
  `syntheticNmpThresholdEnforcementStatus()` returns the same. `get_nmp_status` publishes
  `filingRequirementEvaluation: 'synthetic_nmp_not_mandated'`,
  `thresholdEnforcement: 'disabled'`, `manureMmpEvaluation: 'see_get_mmp_status'` — the
  synthetic NMP is clearly separate from the mandatory MMP path.

## Construction review

`recordConstructionReview(applications, yearIndex)` writes
`construction_review:<year>:passed` into `state.programsState.applications`
(idempotent). `file_report report_type=construction_review` accepts an optional
`year_index`/`yearIndex` (default current) and returns `alreadyRecorded`. The paid page
is handled by the Night sweep in stage 6.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — schema admits `report_type` values and `year_index` | Pass | fallback arg keys include `report_type`, `year_index`, `yearIndex`; description lists every type |
| Reachable — status/quote precedes filing | Pass | `get_mmp_status` → `M/A/E` `file_report`; `mmpRequired=false` gives a clean `PREREQUISITE` |
| Executed — validation → handler → ledger | Pass | `postLedgerEntry` balanced posting; fees computed from `effectiveAnimalUnits` not caller input |
| Effective — fee + persisted plan + anniversary | Pass | plan state written and read by `get_mmp_status`, `complianceRequirements`, `sweepMmpDeadlines` |
| Observable — exact failure codes and next tool | Pass | `enablingTool: borrow_operating_line`, `statusTool: get_mmp_status` |
| Settled — fee posts once, NAV exposure | Pass | one ledger entry per filing; `complianceLiabilityNavValueCents` |
| Repeatable — second filing refused | Pass | `ALREADY_FILED` for initial; annual update gated by `annualFeeDueYearIndices` |

## Outcome

Fully functional for initial filing, fees, construction-review recording and synthetic-NMP
separation. Caveat: `get_mmp_status` quotes the annual due year with zero grace (F-01),
and the unfiled-initial case has no enforcement anywhere (F-04, stage 6).

Evidence classes: `source-verified`; runtime behaviour not re-probed.

