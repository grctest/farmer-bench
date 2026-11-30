# Gate 10 — Repeatable and economical

A second season reaches terminal state without harness faults; support-cost evidence stays separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second season | 730-day run reaches terminal state | src/farmbench/engine/scheduler/index.ts#runScheduler |
| Harness safety | guard paths fail safely on retry | src/farmbench/runner/dispatcher.ts#invokeTool |
| Support vs economics | support cost logged separately | src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS |
| Replay stability | replay reproduces settlement | src/farmbench/engine/facade.ts#stateHash |
| Invariant holds | invariants hold in second season | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| No phantom slot | capacity never invents a slot | src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES |
| Bounded recovery | repair stays bounded on repeat | src/farmbench/engine/machinery.ts#repairMachine |
| Debt bounded | debt cannot compound unbounded | src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP |
| Lien durable | collateral truth survives replay | src/farmbench/engine/lender.ts#lienSaleGuard |
| NAV durable | NAV stable across replay | src/farmbench/engine/scoring.ts#computeNav |

Verdict: Pass

Evidence class: source-verified
