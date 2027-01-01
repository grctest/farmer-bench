# Stage 7 — Profit, repeatability and terminal settlement

**Goal:** compare thin versus timely crews under the same fixed seed through schedulable capacity, task quality, overtime, hiring surge, payroll fines, comp claims and emergency losses into cash and dual-basis NAV; verify a second peak/hire cycle, year-boundary payroll state, invariants and terminal settlement without assuming profitability.

**Stage status: Not verifiable (economic).** No fixed-seed public-dispatcher probe or 365-day season was executed in this pass (no explicit operator authorization). The static levers exist, but a fixed-seed 365-day run cannot be asserted successful or profitable from source alone. The prior report's "Not verifiable" label on this stage also stands for runtime.

## What is source-verified (levers that must drive the comparison)

| Lever | Where it lives | Direction / sign | Class |
|---|---|---|---|
| Schedulable capacity | `capacityResourcesForState` (`capacity.ts:350`) crew = `1 + employed`; per-hand onboarding factor; fatigue multiplier `fatigueCapacityMultiplier`; chore/duty/milking/overhead reserves | hiring adds slots; ramping and exhaustion remove them | source-verified |
| Task quality | `gradeTaskWork` (`task-assignments.ts:570`) from skill, reliability, supervision, specialty, performance; `advanceWorkerPerformanceNight` (`worker-performance.ts:270`) folds outcomes into a rolling score | low skill → `poor`; supervised + reliable → `good` | source-verified |
| Overtime | `updateWorkerDay` (`labor.ts:178`) applies `OWNER_OPERATOR_BANDS.overtimeMultiplier` (1.5×) over `shiftHours`; `planChore` prices `TASK_OVERTIME_MULTIPLIER`; day cap via `workerWithinDailyShiftCap` | over-scheduling raises pay and fatigue | source-verified |
| Hiring surge | `hiringCostCents` (`labour-management.ts:686`) and `hireMarketWageAskCents` (`:705`) | planting 1.35×, harvest 1.4×, calving 1.25× plus low-reliability upcharge | source-verified |
| Payroll fines | `payrollPenaltyCents` (`labour-management.ts:785`) with `PAYROLL_LATE_RATE_PER_DAY = 0.02`, posted nightly by `payrollPenaltyNight` | compounding once overdue past 7 days | source-verified |
| Comp claims | `workersCompClaimCents` (`:813`), covered deductible 5,000c (`:840`) | uncovered injuries are materially more expensive | source-verified |
| Emergency losses | `resolveNightEmergency` (`:268`) set 3 kinds, hours 3/4/2, 1.5× overtime; uncovered loss paths in the tool (`labor.ts:1735-1870`) | only the tool path applies losses (see F-02) | source-verified |
| Cash and NAV | ledger `postLedgerEntry` (`ledger.ts:150`); `navCore` subtracts `outstandingObligationsCents` + `complianceLiabilityNavCents`; both `computeNav` and `forcedLiquidationBreakdown` use `navCore` so wages payable and withheld pay are liabilities in **both** bases | one posting per cost | source-verified |
| Second peak / hire cycle | `hireMarketPoolSize`/`hireMarketCandidate` keyed by `weekIndex` and day-derived `seasonPhase`; no one-shot guard — a second window yields a fresh pool | repeatable in principle | source-verified |
| Year boundary payroll | `payrollDueYearIndex` persisted; `daysBetweenStamps` handles rollover; the due stamp/assessed penalty survive year change | source-verified |
| Invariants | `assertStateInvariants` + `assertFoundationSeams` check cash reconciliation, worker bounds, reserve bounds, `labourManagement` sub-seams each tick | source-verified |
| Terminal settlement | `scoreFarmRun` (`scoring.ts:1408`) returns holding and forced-liquidation NAV with `assertNavBreakdownReconciles` | source-verified |

## What is NOT established

- No evidence that a "never-shorthanded" 365-day strategy is profitable: the only committed 365-day baseline (`docs/reference/scripted-year-baseline.json`) is a scripted driver, not this persona, and its payroll/hire levers are not isolated.
- No evidence that a second hire cycle completes without a harness fault; no runtime terminal-state artifact for this persona exists.
- No evidence of the cash-flow comparison (thin vs timely crew) on a fixed seed.

## Committed context (does not prove persona profit)

`docs/reference/scripted-year-baseline.json` — `ruleset: standard`, `days: 365`, seeds 1/2/3, scenarioSeed 1. The baseline records opening/terminal NAV and profitability for a scripted driver; it carries no hire/payroll breakdown and is **not** this persona. Class: `committed-artifact`.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| All economic levers are state-derived (no caller price lever) | pass | source-verified |
| Wages/payroll reach cash once and survive retries | pass (stage 5) | source-verified |
| Unpaid wages and withheld pay are liabilities in both NAV bases | pass | source-verified |
| Year-boundary payroll state survives the rollover | pass | source-verified |
| Invariants validate the labour seams each tick | pass | source-verified |
| Second peak/hire cycle possible | pass (source only) | source-verified |
| A fixed-seed 365-day run reaches terminal settlement without harness fault | not established | — |
| Persona profitability (thin vs timely crew) | not established | — |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

The economic verdict is unchanged: no fixed-seed 365-day persona probe was executed, so persona profitability remains **not established**. The technical defects (F-01..F-06) are remediated and verified as recorded in `findings-and-fixes.md#Implementation status`.
