# Stage 6: Payroll, morale and retention

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional (OPE-01 Low, OPE-03 fixed).** Evidence: source-verified + committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wage band and validation | `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:140`), handler `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:430-448`) | source-verified | 1800–3200¢ enforced (OPE-01) |
| Overtime 1.5x settled once | `updateWorkerDay` (`labor.ts:112-132`), `settleWorkerPay` (`:169-211`), Night loop (`labor-system.ts:1040-1075`) | source-verified + committed-artifact | all three paths now use catalog multiplier (OPE-03 fixed) |
| Penalties/comp | `payrollPenaltyCents` (`labour-management.ts:776`), `workersCompPremiumCents` (`:792`) | source-verified | late pay and premium applied |
| Morale/retention | `moraleBand`, `resignationRisk` (`crew-morale.ts:6-17`) | source-verified | bands and fatigue/late-pay risk live |
| Ledger | `postLedgerEntry` (`ledger.ts`) | source-verified | wages posted once at Night |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `pay_payroll`, `set_workers_comp`, `pay_bonus` registered once. |
| Reachable | Operator employed with accrued wages at Night. |
| Executed | `settleWorkerPay` pays accrued wages, withholding only on failed critical review; ledger posted once. |
| Effective | Hourly wage bounds prevent mint/siphon; overtime premium now consistent across paths. |
| Observable/recoverable | `get_worker_performance`/`get_worker_exposure` publish wage/morale/fatigue; notices name enabling tools. |
| Settled/durable | Worker seam and ledger persist; runtime survival not probed. |
| Repeatable/economical | Deterministic payroll math; no fixed-seed run. |

## Stage-specific trace

The wage band key mismatch (`machinery` band vs `operator` role string) is resolved by `ROLE_WAGE_BAND` (`labour-management.ts:139-145`); the prompt's 1500¢ floor is stale (OPE-01). OPE-03 is fixed: `assign_task` now uses `OWNER_OPERATOR_BANDS.overtimeMultiplier` when hours exceed shift (`tools/registry/field-work.ts:826`, commit `b22a8a34`). `workersCompPremiumCents` prices cover at 6% of payroll (`labour-management.ts:584,792`).

## Stage findings and fixes

OPE-01 (Low), OPE-03 resolved. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an operator at 3200¢/hr with 2 overtime hours settles once with 1.5x premium.
- Negative: 1500¢ or 3300¢ returns `WAGE_OUT_OF_BAND`; late payroll raises `resignationRisk`.
- Probe status: **not run**.
