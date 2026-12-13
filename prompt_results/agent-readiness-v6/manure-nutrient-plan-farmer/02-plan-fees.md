# Stage 2 - Plan and fees

Persona files the MMP and pays its fees. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `file_report` (`report_type` `mmp`, `mmp_initial`, `mmp_annual_update`, ...) | `src/farmbench/tools/registry/compliance.ts:64-277` | M/A/E |
| `record_construction_review` | `src/farmbench/engine/compliance.ts:608-618` via the compliance tool | M/A/E |
| MMP engine | `src/farmbench/engine/manure-management.ts#manureManagementStatus` (`216-337`), `#mmpCadenceWindow` (`106-150`), `#mmpCadenceStatus` (`160-188`) | - |
| Fees | `MMP_INITIAL_FILING_FEE_CENTS` 25,000, `MMP_ANNUAL_FEE_CENTS_PER_AU` 15, min 1,500, cap 50,000, construction permit 25,000 (`17-25,70-83`) | - |
| Framework | `MMP_CALIBRATED_FRAMEWORK` (`70-83`), `MMP_RECORD_RETENTION_YEARS` 5 (`28`) | P-Index/soil test 4 years, one soil sample per 10 acres |
| Synthetic NMP | `syntheticNmpThresholdEnforcementStatus` (`457-460`) = `disabled` | separate from MMP |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Prerequisite | filing refused below the AU threshold | pass | `compliance.ts:78-89` | source-verified |
| Sequencing | annual before initial refused; second initial refused | pass | `93-113` | source-verified |
| Anniversary | annual needs a due year; no due year refused | pass | `118-130` | source-verified |
| Fee | initial = initial fee + permit quote; annual = all arrears; positive-safe-integer check; cash gate | pass | `133-158` | source-verified |
| Settlement | one `professional_fees`/`cash` posting; plan records persist | pass | `209-260` | source-verified |
| Cash authority | cash decremented from the `finance` field rather than the ledger balance | partial (MF-12, Low) | `248-251` | source-verified |
| Retention | retained-through year persisted | pass | `159-171,206` | source-verified |
| Plan status | cadence readout matches enforcement | **fail** (MF-01) | `mmpCadenceStatus` vs `sweepMmpDeadlines` | source-verified |
| Construction review | recorded as a passed marker consumed by the sweep | pass | `compliance.ts:608-618,715-776` | source-verified |
| Simulation-only | external submission explicitly not performed | pass | `266-274,316-318` | source-verified |
| NMP distinction | synthetic NMP path separate (`get_nmp_status`) | pass | `compliance.ts:695-...`; `manure-management.ts:85-86,457-460` | source-verified |

## Trace

1. `file_report` with an MMP type calls `fileManureManagementPlan`, which requires the animal catalog, MMP applicability, correct ordering and a due annual year.
2. It charges the fee (initial plus construction permit quote, or annual arrears), appends a `ManureManagementPlanFiling` with covered years, effective AU, facility ids, application record ids, fee, retention year and `submissionStatus: 'simulation_recorded_unverified'`, posts the ledger entry and updates `manureManagementPlan` (initial date/anniversary or `lastAnnualFeePaidYearIndex`).
3. `record_construction_review` appends `construction_review:<year>:passed`, which `sweepMmpDeadlines` reads before penalising.
4. No NAV effect beyond cash.

## Notes

- The anniversary day is stamped at the initial filing day; the annual fee becomes due on that day in later years.
- The plan's P-Index/soil-test cadence is reported (and `mmpCadenceStatus` exposes due flags) but no Night pass enforces those updates - only the annual fee and construction review are enforced.
