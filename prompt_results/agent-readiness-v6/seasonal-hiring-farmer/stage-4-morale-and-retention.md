# Stage 4: morale and retention

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Morale and resignation risk are live | `get_worker_performance` | `moraleBand`/`resignationRisk` computed | fatigue/hours/pay-lateness inputs | Night domain passes | worker seam | notices | n/a | crew-morale.ts#moraleBand, #resignationRisk | source-verified |
| Night quits and accrued wages settle | Night passes | `updateWorkerDay`/`settleWorkerPay` live | quit roll leaves wages payable | labor-system Night | worker wage seam | notice | ledger | labor.ts, labor-system.ts#runNightDomainPasses | source-verified |
| Schedule tool affects retention inputs | `set_worker_schedule` | registered in labor registry | hours/fatigue updated | n/a | worker seam | n/a | n/a | labor registry | source-verified |
| Owner-only vs hired paths distinguished | tool surface | owner/hired seams separate | n/a | Night | n/a | n/a | n/a | labor.ts#updateWorkerDay | source-verified |

## Complete source trace

`moraleBand` and `resignationRisk` are computed from fatigue, hours, pay lateness, housing and injuries; Night labour passes settle worker pay and process quits with accrued wages still payable. `set_worker_schedule` changes the hours/fatigue inputs, and `get_worker_performance` exposes the resulting morale risk with actionable notices. Owner-only and hired-crew paths are separate. Timely hiring/payroll therefore changes retention and capacity through live state.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
