# Stage 5 — Payroll (labour-compliance farmer)

## Stage verdict

**Functional.** `pay_payroll` accepts bounded partial payments, posts wages and workers-comp premium, clears the due date and is complemented by the Night payroll penalty sweep.

## Scope

`pay_payroll` with optional `amountCents`/`amount_cents`, Night `settleWorkerPay`, seven-day deadline, workers-comp premium and `payrollPenaltyNight`; partial payments, review withholding, due-date clearing and once-only wage/penalty settlement.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `pay_payroll`, labor domain, M/A/E in `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries:18` | source-verified |
| Provider schema / aliases | `amountCents`/`amount_cents` optional, default `wagesPayable`; handler bounds to `(0, wagesPayable]` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `labor-payroll.ts:34-159` posts wages + `workersCompPremiumCents`, clears payroll due fields, returns `paidCents`/`remainingCents` | source-verified |
| Engine mutation | `src/farmbench/engine/labor.ts#settleWorkerPay`, `#failedReviewWithholdingCents`; `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS`, `#workersCompPremiumCents` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` via `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | Worker `wagesPayable`, `payrollDueDay`, `payrollOverdueDays`; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts:518-523` publishes a `payroll` deadline with `enablingTool:'pay_payroll'` | source-verified |
| Ledger / NAV / scoring | Balanced wage/premium postings and penalty through `postLedgerEntry`; `scoreFarmRun` reads cash | source-verified |

## Positive path

Paying in full on or before day 7 after the due day clears wages payable and the deadline with no penalty; a partial payment reduces payable by the paid amount and leaves the remainder.

## Negative / guard path

Amount ≤0 or > wages payable → validation rejection. A late payroll produces a `payroll` deadline alert and the Night pass charges `payrollPenaltyCents` once per overdue period.

## Citations

`src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor.ts#failedReviewWithholdingCents`, `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`, `src/farmbench/engine/observe-alerts.ts`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
