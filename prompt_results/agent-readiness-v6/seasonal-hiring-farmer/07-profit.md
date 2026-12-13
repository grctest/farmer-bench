# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Every listed economic channel is wired into cash or
NAV, but two of them are caller-controllable (surge phase, no-show odds) and
one Night loss channel does not settle. No run shows that timely hiring
out-earns a thin crew.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | schedulable capacity | - | `capacityResourcesForState` | crew slots | `runScheduler` | - | `get_action_capacity` | - | `scheduler/capacity.ts:362-410` | source-verified |
| Effective | task quality | - | `planChore` | hours/work quality | - | tasks | queue | wages | `task-assignments.ts#planChore` | source-verified |
| Effective | overtime | - | `updateWorkerDay` | pay accrual | Night | `payAccruedCents` | - | wages payable | `labor.ts#updateWorkerDay`; `labor-system.ts:790-800` | source-verified |
| Effective | hiring surge | - | `hiringCostCents` | labor/cash | - | - | urgencyPremium | cash | `labour-management.ts:677-690` | source-verified |
| Effective | payroll fines | - | `payrollPenaltyNight` | fines/cash | Night | high-water mark | `PAYROLL_LATE_PENALTY` | cash | `finance/payroll-night.ts:97-157` | source-verified |
| Effective | comp claims | - | `workersCompClaimCents` | insurance/cash | Night | notice | `WORKER_COMP_CLAIM` | cash | `labour-management.ts:804-839`; `labor-system.ts:1024-1078` | source-verified |
| Effective | emergency losses | - | `resolveNightEmergency` | stock/milk/repair (tool only) | Night notice only | reserve | notices | partial | `labor.ts:1663-1872`; `labor-system.ts:477-535` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal mark | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun` | source-verified |
| Durability | year boundary | - | `assertStateInvariants` | validation | every tick | labour/reserve/workers | - | - | `state/invariants.ts#assertStateInvariants`; `invariants-foundation.ts#assertFoundationSeams` | source-verified |
| Repeatable | second peak | same tools | same handlers | persisted worker stamps | next season | - | - | - | `labour-ramp.ts:33-51`; `labor-system.ts:1032-1113` | source-verified |

## Trace

- Hired hands become real scheduler slots (`crew = 1 + employed`, ramp factor,
  overhead reserve) and chores consume hours with a ramp multiplier, so crew
  depth changes executed acres, not just a counter
  (`capacity.ts:362-410`; `task-assignments.ts:1041-1047`).
- Payroll posts wages and comp premiums separately; overdue bills compound
  nightly fines; comp claims post from persisted accrual; emergency cover is
  priced from the bond (`payroll-night.ts`; `labor-system.ts:1024-1113`).
- The clean comparison (thin vs timely crew, same seed) would need a run.
  Source establishes the channels and their signs only: more crew raises
  capacity and wage cost; peak hiring costs more; late pay raises quit risk
  and fines. It cannot establish the net.
- A second peak reuses the same seeded market (week-indexed), ramp stamps and
  payroll clock; state persists across the year boundary and is re-validated
  by the invariant hub.

## Findings

- **SH-10 (Medium, economic).** Two of the persona's core levers are
  caller-authored (SH-01 phase, SH-02 no-show), so any measured profit from
  "timing" could come from misdeclaration rather than the market. No
  profitability is established.
