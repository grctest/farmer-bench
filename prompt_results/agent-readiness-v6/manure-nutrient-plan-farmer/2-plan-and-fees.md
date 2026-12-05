# Stage 2 — Plan and fees

Gate verdict: **Partially functional** (source-verified). Initial filing + annual-update fee path is live and state-derived; construction review is self-attested; P-index/soil cadence is display-only; unknown report types silently succeed.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `file_report report_type=mmp|manure_management_plan` phase `M/A/E` | `complianceToolEntries` order 34 | `fileManureManagementPlan(state,'auto')` | appends filing, stamps `initialFiledAt`+anniversary | `sweepMmpDeadlines` reads plan | `manureManagementPlan.filings[]` | `get_mmp_status` | debit `professional_fees`/credit `cash`, cash = ledger balance | `tools/registry/compliance.ts:483-484,61-258 fileManureManagementPlan` | source-verified | Executed/Settled (initial) |
| `mmp_initial` / `mmp_annual_update` | same entry, lowercased dispatch `:486-491` | kind forced `initial`/`annual_update` with PREREQUISITE/ALREADY_FILED guards `:90-127` | annual only if `annualFeeDueYearIndices.length>0` | — | `lastAnnualFeePaidYearIndex=max(due)` | statusTool echoed | annual fee = `status.annualFeeDueCents` | same | source-verified | Reachable |
| `record_construction_review` phase `M/A/E` | `financeFilingsToolEntries` order 21.97 | `recordConstructionReview(applications, yearIndex)` | appends `construction_review:<y>:passed` marker only | `sweepMmpDeadlines` `constructionReviewPassed` (any year) | `programsState.applications` | `passed:true` | **none — no fee** | `tools/registry/finance-filings.ts:32-78`; `engine/compliance.ts:541-551` | source-verified | **Effective ✗ (MF-B)** |
| `get_nmp_status` phase `*` | order 40 | synthetic NMP reader | none | none (enforcement `unconfigured`) | `nutrientManagementPlans` | `thresholdEnforcement:'disabled'`, `annualRecordDeadlineEnforcement:'unconfigured'` | none | `tools/registry/compliance.ts:618-692` | source-verified | Observable (distinct seam) |

## Trace

- Fees: initial = `MMP_INITIAL_FILING_FEE_CENTS` (25,000) + `constructionPermitFeeQuoteCents` (25,000 iff `effectiveAnimalUnits>=1000`, `engine/manure-management.ts:382-393`); annual = clamp(15c × AU, 1,500, 50,000) per due year (`:335-348`). Cash checked before posting; cash set from `accountBalanceCents` in most paths — **note**: `fileManureManagementPlan` sets `cashCents - feeCents` directly (`compliance.ts:231`) rather than ledger-derived balance; equivalent iff ledger cash invariant held on entry (invariants run at tick boundaries, not asserted here).
- Filing persists `animalUnitCapacity: status.animalUnitCapacity` — **design only**, excluding live-herd AU that may have triggered `mmpRequired` and the initial construction quote (MF-C). Night re-prices from this filed number.
- Anniversary: initial filing stamps `anniversaryDayOfCropYear = clock.day`; due years are `filedYear+1 .. clock.yearIndex` (`mmpCadenceWindow`, `manure-management.ts:106-150`). **Source-derived impossibility in-horizon:** a year-0 filing has zero due years until year 1 same day — annual fee/penalty cannot occur in the first 365 days.
- Cadence (MF-01/MF-D): `mmpCadenceStatus` (`:160-188`) computes `pIndexUpdateDue`/`soilTestDue` from `initialFiledAt.yearIndex` only (≥4y), `soilSamplesRequired=ceil(acres/10)` whenever required. No filing updates a "last P-index/soil-test year", so once true it stays true forever; `sweepMmpDeadlines` never reads these flags. Status `annualUpdateCadence` is therefore advisory-only despite enforcement-sounding labels.
- Synthetic NMP (`report_type=nmp`) is voluntary, fee `SYNTHETIC_NMP_FILING_FEE_CENTS` recorded but not charged (no ledger posting in `fileNutrientManagementPlan`), threshold disabled — correctly distinguished from MMP in descriptions.
- MF-H: after named-requirement branch returns (`:500-550`), fallback at `:551-611` re-finds the same requirement (always undefined there) → unknown `report_type` returns `OK {penaltyCents:0}` and records nothing. Caller `daysLate` is read but unreachable for known ids. Prompt-note MF-03 ("accepts caller penalty rate/cap") is **stale for rate/cap** (engine constants used), live only as silent-success for unknown types.

## Gate assessment

Exposed ✓ (aliases `mmp/manure_management_plan/mmp_initial/mmp_annual_update` all dispatch). Executed ✓ initial; annual unreachable in year 0 by construction. Effective ✗ construction review + cadence. Settled ✓ fees post once (initial guard `ALREADY_FILED`).
