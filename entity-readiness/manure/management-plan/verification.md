# Verification — MMP

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources for every cited symbol. No `bun test`, full check chain, dispatcher probe or provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Symbol verification (grep)

Present: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `DOMAIN_REJECTION_CODES`, `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_CENTS_PER_AU`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS`, `MMP_RECORD_RETENTION_YEARS`, `MMP_CALIBRATED_FRAMEWORK`, `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT`, `manureManagementStatus`, `manureManagementAnnualFeeCents`, `manureManagementAnnualFeeDueYears`, `mmpConstructionPermitFeeCents`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `MMP_ANNUAL_UPDATE_GRACE_DAYS`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `sweepMmpDeadlines`, `recordConstructionReview`, `mmpCadenceView`, `mmpOverduePenaltyCents`, `manureManagementPlan` state, `assertManureManagementPlanState`, `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`, `get_mmp_status`, `file_report`, `get_manure_applications`.

Absent as claimed/found: an MMP key in `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS`; a `manureStorage` read in `manure-management.ts` (F-01); callers of `mmpCadenceView`/`mmpOverduePenaltyCents` (F-11); MMP fields in `observe.ts`/`observe-views.ts` (F-09); MMP notice codes in `NOTICE_TOOL_BY_CODE` (F-09); a compliance NAV bucket in `scoring.ts` (F-07).

## Cross-checks

- Registry uniqueness asserted (`registry.ts:452-462`); `get_mmp_status`, `file_report` and `get_manure_applications` single, non-placeholder.
- Guard codes (`PREREQUISITE`, `ALREADY_FILED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`) present in `tools/tool-codes.ts`; `file_report report_type:mmp` routes to `fileManureManagementPlan` at `registry/compliance.ts:466-470`.
- Night chain: `finance/lending-night.ts:118-124` calls `sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines` in order.
- Source-derived figures: 500 AU threshold, 25,000¢ initial/permit fee, 15¢/AU annual bounded 1,500–50,000¢, 10% late penalty capped 45,000¢, 30-day grace, 1,000 AU construction review, 5-year retention, synthetic-N enforcement disabled.
- Live sweep duplicates cadence math rather than calling `mmpCadenceView` (verified by grep, F-11).

## Not established

No fixed-seed dispatcher run, no second-year MMP measurement, no probe of filing or penalty paths, no MMP-specific profitability measurement. `lat` CLI not installed; `lat check` could not be executed. No `lat.md/` file modified.
