# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Schedulable capacity from hires | pass | `capacityResourcesForState` counts employed hands; ramp factor slows them | source-verified |
| Task quality | pass | `planChore` hours, attendance rolls, fatigue | source-verified |
| Overtime | pass | `updateWorkerDay` overtime multiplier when allowed | source-verified |
| Hiring surge | partial | surge applied, but caller phase can dodge it (SH-3) | source-verified |
| Payroll fines | pass | `payrollPenaltyNight` incremental | source-verified |
| Comp claims | pass | covered hands pay the deductible, uncovered the full schedule | source-verified |
| Emergency losses | partial | Night path notice-only (SH-2) | source-verified |
| Second peak / year boundary | pass | hire stamps and payroll state are year-indexed; second hiring cycle works | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | thin vs timely crews not simulated | not verifiable |

## Trace

- Cash/NAV: hiring cost, wages, premiums, fines, emergency overtime; NAV includes machinery/assets and cash.
- Invariants: `assertStateInvariants`, `assertFoundationSeams`.
- Symbols: `scoreFarmRun`, `accountBalanceCents`.

## Notes

No seed establishes profitability. The persona's edge (timely depth) is real in capacity terms, but the caller-controlled hiring price and the incomplete Night emergency settlement weaken the intended trade-offs.
