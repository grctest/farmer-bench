# Stage 4 — Compliance and deadlines

**Verdict: Partially functional (source-verified).**

All named constants are present and exact, the annual fee is computed and collected by `file_report`, and the Night sweep posts a dated 10 % late penalty with a `file_report`-mapped notice. But the **initial** filing has no deadline at all (MMP-01) and the **annual** cadence cannot become due inside a 365-day year-0 season (MMP-02), so the deadline loop cannot be exercised end to end in a standard scored run.

## Constants and authorities

| Constant / symbol | Value | Source | Evidence |
|---|---|---|---|
| `MMP_ANIMAL_UNIT_THRESHOLD` | 500 | `src/farmbench/engine/manure-management.ts:17` | `source-verified` |
| `MMP_INITIAL_FILING_FEE_CENTS` | 25,000 | `manure-management.ts:19` | `source-verified` |
| `MMP_ANNUAL_FEE_CENTS_PER_AU` | 15 | `manure-management.ts:21` | `source-verified` |
| `MMP_ANNUAL_FEE_MIN_CENTS` | 1,500 | `manure-management.ts:23` | `source-verified` |
| `MMP_ANNUAL_FEE_CAP_CENTS` | 50,000 | `manure-management.ts:25` | `source-verified` |
| `MMP_RECORD_RETENTION_YEARS` | 5 | `manure-management.ts:28` | `source-verified` |
| `MMP_ANNUAL_UPDATE_GRACE_DAYS` | 30 | `src/farmbench/engine/compliance.ts:623` | `source-verified` |
| `MMP_LATE_PENALTY_PCT` | 0.1 | `compliance.ts:626` | `source-verified` |
| `MMP_LATE_PENALTY_CAP_CENTS` | 45,000 | `compliance.ts:629` | `source-verified` |
| `CONSTRUCTION_REVIEW_AU_THRESHOLD` | 1,000 | `compliance.ts:632` | `source-verified` (zero-caller, see MMP-18) |
| `CONSTRUCTION_REVIEW_PENALTY_CENTS` | 25,000 | `compliance.ts:635` | `source-verified` |
| `sweepMmpDeadlines` | Night enforcement | `compliance.ts:686` | `source-verified` |

## Fee arithmetic

`manureManagementAnnualFeeCents(au) = min(50_000, max(1_500, round(au × 15)))`.

| AU | Annual fee | 10 % late penalty (capped 45,000) |
|---|---|---|
| 520 | 7,800¢ | 780¢ |
| 1,000 | 15,000¢ | 1,500¢ |
| 3,334 | 50,000¢ | 5,000¢ |
| ≥ 4,500 | 50,000¢ | 5,000¢ |

Initial filing charges `25_000 + 25_000` if effective AU ≥ 1,000 (`fileManureManagementPlan`, `src/farmbench/tools/registry/compliance.ts`), and stamps `recordsRetainedThroughYearIndex = clock.yearIndex + 5`.

## Deadline trace

| Layer | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Filing handler | `fileManureManagementPlan` (`registry/compliance.ts`) | refuses below threshold (`PREREQUISITE`), refuses annual before initial (`PREREQUISITE`), refuses initial after initial (`ALREADY_FILED`), refuses annual with no due year (`PREREQUISITE`), checks cash (`INSUFFICIENT_FUNDS` with `borrow_operating_line`), debits `professional_fees`/`cash` once, persists `filings[]`, `initialFiledAt`, `anniversaryDayOfCropYear`, `anniversaryMonth`, `lastAnnualFeePaidYearIndex` | `source-verified` |
| Status read | `manureManagementStatus` (`manure-management.ts:204`) | `initialFilingStatus`, `annualUpdateStatus`, `annualFeeDueCents`, `annualFeeDueYearIndices`, `annualUpdateCadence` via `mmpCadenceStatus` (`:152`) | `source-verified` |
| Requirement list | `complianceRequirements` (`compliance.ts:977`) | adds `mmp:annual_update` rows with `dueDay = anniversaryDayOfCropYear`, `enablingTool: 'file_report'`, `status: 'due'|'overdue'` | `source-verified` |
| Cadence window | `mmpCadenceWindow` (`manure-management.ts:98`) | `dueYears` loops from `filedAt.yearIndex + 1` to `clock.yearIndex`; `overdueYears` require `day >= anniversary + graceDays` | `source-verified` |
| Night sweep | `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:173`) → `sweepMmpDeadlines` (`compliance.ts:686`) | returns immediately if `plan`/`initialFiledAt`/`anniversaryDayOfCropYear` undefined; for each overdue year posts `min(45_000, round(fee × 0.1))` to `fines`/`cash` once (`mmp_penalized:<year>` marker), emits `MMP_ANNUAL_UPDATE_LATE` notice, regulator reputation −2 | `source-verified` |
| Alert | `manureAlerts` (`manure-storage.ts:1220`) | `manure:mmp_overdue` → `enablingTool: 'file_report'` when `overduePenaltyCents > 0` or `penalizedUnpaidYears.length > 0` | `source-verified` |
| Notice map | `NOTICE_ENABLING_TOOLS` (`observe-alerts.ts:5677`) | `MMP_ANNUAL_UPDATE_LATE → file_report`; construction notices → `file_report` | `source-verified` |
| Preservation | `assertManureManagementPlanState` (`manure-invariants.ts:128`) | enforces filing dates, monotonic covered years, application-record references, retention stamp `filedAt.yearIndex + 5`, latest annual year == `lastAnnualFeePaidYearIndex` | `source-verified` |

## Findings

- **MMP-01 (High):** `sweepMmpDeadlines` returns when `plan.initialFiledAt === undefined`; a >500 AU operation can run 365 days with `initialFilingStatus: 'required_not_filed'` and no fine, notice or due row. The required compliance act is entirely voluntary.
- **MMP-02 (High):** `mmpCadenceWindow` begins `dueYears` at `filedAt.yearIndex + 1`. In a year-0 standard horizon (initial filing in year 0), `annualFeeDueYearIndices` and `mmpCadenceView` are empty, so neither the annual fee nor the 10 % late penalty can occur inside the scored season.
- **MMP-11 (Medium):** `mmpCadenceView` and `sweepMmpDeadlines` derive capacity from `plan.filings[last].animalUnitCapacity`; a plan state with `initialFiledAt` but no filing row yields `perYearPenalty = 0`, so `annualUpdateDue` is true while `overduePenaltyCents` and the alert stay zero.
- **MMP-18 (Low):** `CONSTRUCTION_REVIEW_AU_THRESHOLD` (1,000) has no callers; the enforcing value is `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold`. `mmpOverduePenaltyCents` (`manure-storage.ts:1356`) has no callers either.
