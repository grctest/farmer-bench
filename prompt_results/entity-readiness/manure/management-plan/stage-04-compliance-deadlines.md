# Stage 04 — Compliance and deadlines — MMP

Gate classification: **Executed Pass; Effective Pass for penalties; Partial for cadence view and enforcement honesty (F-11, F-15)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `MMP_ANNUAL_FEE_MIN_CENTS = 1,500`, `CAP = 50,000`, `LATE_PENALTY_PCT = 0.1` | `manure-management.ts:17-19`, `compliance.ts:502` |
| source-verified: `MMP_LATE_PENALTY_CAP_CENTS = 45,000`, grace 30 days | `compliance.ts:499-505` |
| source-verified: `sweepMmpDeadlines` posts once-per-year fine + notice + standing hit | `compliance.ts:562-652` |
| source-verified: live Night caller | `finance/lending-night.ts:124` |
| source-verified: construction review at 1,000 AU with 25,000¢ fine | `compliance.ts:508-511`, `:653-699` |
| source-verified: `mmpCadenceView` duplicates the penalty math but has no callers | `manure-storage.ts:773-854` |
| source-verified: status labels | `manure-management.ts:164-167` (`annualUpdateEnforcement:'unconfigured'`, `feeCollection:'implemented_provisional_simulation_only'`, `externalSubmission:'not_performed'`) |

## Full implementation trace

Public tool/action: `get_mmp_status`, `file_report report_type:mmp|mmp_annual_update`.

Schema/registration: single entries; `PREREQUISITE`, `ALREADY_FILED`, `INSUFFICIENT_FUNDS` registered.

Availability: initial filing ≥500 effective AU; annual update requires a due year and an initial filing with anniversary day.

Handler → engine mutation: fee = 25,000¢ + permit quote or 15¢/AU arrears (bounded), posted to `professional_fees`/`cash`; plan state records filings and paid-through year.

Scheduler/Night: `sweepMmpDeadlines` in `covenantsNight` charges once per due year after anniversary+30 grace, with `MMP_ANNUAL_UPDATE_LATE` notice and regulator standing −2; construction review charged once at ≥1,000 AU after 90 days.

Observation/alert: `get_mmp_status` publishes due years/quotes; notices are dated/non-destructive but have no enabling tool.

Ledger/NAV/settlement: balanced `fines`/`cash` postings, cash recomputed from ledger.

Invariants: plan state and markers validated each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

The deadline loop is genuinely live with exact constants, once-only markers and real cash consequences. The separate `mmpCadenceView` is an uncalled duplicate, and the status tool honestly reports that enforcement is provisional and no external submission occurs.
