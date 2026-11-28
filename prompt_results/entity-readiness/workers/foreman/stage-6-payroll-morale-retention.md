# Stage 6: Payroll, morale and retention

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wage band | `ROLE_WAGE_BAND.foreman = 'machinery'` (`labour-management.ts:139-145`) | source-verified | hired wage band from catalog (1800–3200c/hr) |
| Payroll settlement | `settleWorkerPay` (`labor.ts:169-211`), Night loop (`labor-system.ts:1040-1075`) | source-verified | wages paid once; failed critical review withholds with notice |
| Penalties/comp | `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompPremiumCents` (`:792`) | source-verified | late payroll compounding and premium applied |
| Morale/retention | `moraleBand`, `resignationRisk` (`crew-morale.ts:6-17`) | source-verified | bands at 70/45/20; risk = fatigue/100 + 0.25 if pay late |
| Ledger | `postLedgerEntry` (`ledger.ts`) | source-verified | one wages line per night settlement |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `pay_payroll`, `set_workers_comp`, `manage_workforce` registered once. |
| Reachable | Foreman employed and `payAccruedCents > 0` at Night. |
| Executed | Night loop calls `settleWorkerPay`, accumulates `wagesPayable`, posts ledger once. |
| Effective | Late pay raises `resignationRisk`; a real quit/no-show risk exists (`noShowProbFor`, `task-assignments.ts:422`). |
| Observable/recoverable | `get_worker_performance`/`get_worker_exposure` publish morale band/risk; payroll notices name enabling tools. |
| Settled/durable | Wages and withheld pay persist in worker seams; runtime survival not probed. |
| Repeatable/economical | Deterministic payroll math; no fixed-seed run. |

## Stage-specific trace

`settleWorkerPay` withholds accrued wages when `verifyTask` stamped `reviewState: 'failed'`/`'reviewed_bad'` (`labor.ts:174-181`) and emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (`:200-209`). Because failed critical review is owner-only (FOR-01), only an owner can release that hold. `resignationRisk` is `fatigue/100` plus 0.25 when pay is late (`crew-morale.ts:13-17`); low morale produces a real no-show/quit risk, not a notice.

## Stage findings and fixes

FOR-01 (Medium, wage-hold consequence). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a foreman with accrued wages and no failed review settles once at Night.
- Negative: late payroll raises resignation risk; a failed critical review withholds pay until owner `verify_task`.
- Probe status: **not run**.
