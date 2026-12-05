# 107 Stage 4 — Payroll

**Stage verdict: FUNCTIONAL.** Wages accrue Nightly to a single payable,
post cash exactly once through `pay_payroll`, compound a late penalty when
ignored, and reach insolvency through the shared bankruptcy gate. Minor
friction: the insufficient-funds rejection names no enabling tool (F107-04).

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `pay_payroll` (labor, `M/A/E`, order 49.9) + `get_upcoming_obligations`/`project_cash_flow` payable wall. | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` |
| Reachable | Night crew pass settles accrued pay to `wagesPayableCents` (straight time already accrued; overtime premium only), withholds pay on failed critical review (`settleWorkerPay` → escrow + `verify_task` notice). | `labor-system.ts` crew Night pass; `labor.ts#settleWorkerPay` (lat machinery-labor#Labor) |
| Executed | `payrollPenaltyNight` (Night order, finance composer) posts incremental late penalty (`payrollPenaltyCents`, 7-day deadline, compounding `(1+rate)^days − 1`) to `fines`/`cash`, assessed-total guarded so retries never double-post; `PAYROLL_LATE_PENALTY` notice. | `finance/payroll-night.ts#payrollPenaltyNight`; `labour-management.ts#payrollPenaltyCents`, `#PAYROLL_DEADLINE_DAYS` |
| Effective | `pay_payroll` debits `labor` (+ comp premium to `insurance` on covered share), credits `cash`, reduces payable, refreshes `cashCents` from the ledger. Second call cannot re-pay a zeroed bill (`no wages payable`). Amount above payable refused; amount above cash → `INSUFFICIENT_FUNDS {requiredCents}` — specific, non-destructive, but **no `enablingTool`** (F107-04). | `labor-payroll.ts` pay handler |
| Observable | Payable wall in observation cash-flow view + high-severity alert when payables exceed cash; overdue notice `Unpaid payroll … pay_payroll settles it`; penalty notices nightly. | `observe-alerts.ts`; `finance.ts#Obligations` (`upcomingObligationItems`) |
| Settled/durable | NAV obligations include `wagesPayableCents` exactly once (comment-pinned: no accounts_payable double count). Penalties draw cash, can drive it negative → `covenantsNight` sweeps operating line → `bankruptcyReason` (`insolvent` after 3 negative-NAV days, `persistent_negative_cash` after 5 days < −200,000c at line). Emergency micro-credit exists as distress instrument (gate semantics test-pinned: healthy draws allowed, cap 500,000c). | `scoring.ts#outstandingObligationsCents`, `#bankruptcyReason`; `credit.ts#emergencyMicroDistressReason` |
| Repeatable/economical | Partial payments allowed (pay down before deadline; premium priced on covered share of amount). Disability sick pay (15,000c/day after 7-night wait, enrolled cover) offsets cover cost on Night — income, not wages. | `labor-payroll.ts`; `wellbeing-system.ts#OWNER_SICK_PAY_CENTS_PER_DAY` |

## Trace

Bound orders → Night `labor-system` accrual (`wagesPayableCents`,
`payrollDueDay/OverdueDays`) → finance Night `payrollPenaltyNight` →
observation payable wall → `pay_payroll` ledger debit → NAV obligations →
`bankruptcyReason` gate in dispatcher/scoring. Order is hash order
(labor Night before finance penalties) — reordering would change run
identity (`finance-night` composer).
