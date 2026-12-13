# Stage 5 - Payroll

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** `pay_payroll` settles integer wage amounts before the
seven-day deadline, splits wages and the covered-hand comp premium into two
ledger lines, permits partial payment, keeps the bill's due state, and cannot
double-charge. Night ageing and penalties are incremental.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `pay_payroll` `action=pay`, M/A/E | order 49.9 | `laborPayrollToolEntries` | pays bill | - | `labour.wagesPayableCents` | - | labor/cash + insurance/cash | `src/farmbench/tools/registry/labor-payroll.ts:19-224` | source-verified |
| Reachable | bill exists | - | - | refuses when no payable | - | - | `VALIDATION_ERROR` | - | `labor-payroll.ts:27-34` | source-verified |
| Executed | amount bounds | - | - | integer, 0 < amount <= payable | - | - | `VALIDATION_ERROR` with payable | - | `labor-payroll.ts:35-50` | source-verified |
| Executed | funds | - | - | refuses | - | unchanged | `INSUFFICIENT_FUNDS` + `borrow_operating_line` | - | `labor-payroll.ts:102-112` | source-verified |
| Effective | wage line | - | `postLedgerEntry` | labor debit / cash credit | - | - | - | cash | `labor-payroll.ts:113-129` | source-verified |
| Effective | comp premium | `WORKERS_COMP_PREMIUM_RATE` 6% | `workersCompPremiumCents` | insurance debit / cash credit | - | - | - | separate line | `labour-management.ts:792-797`; `labor-payroll.ts:130-148` | source-verified |
| Effective | partial payment | - | - | remaining payable kept | - | due day/year/overdue/assessed preserved | - | - | `labor-payroll.ts:149-203` | source-verified |
| Effective | duplicate guard | - | - | second call sees reduced bill | - | no payable -> refusal | - | - | `labor-payroll.ts:27-34, 149-156` | source-verified |
| Settled | Night ageing | - | - | due day/overdue days | `createLaborSystem` Night | `payrollDueDay`, `payrollOverdueDays` | `PAYROLL_NOW` | - | `labor-system.ts:1032-1113` | source-verified |
| Settled | late penalty | - | `payrollPenaltyCents` | fines/cash | `payrollPenaltyNight` | `payrollPenaltyAssessedCents` high-water | `PAYROLL_LATE_PENALTY` | cash | `finance/payroll-night.ts:19-179`; `labour-management.ts:776-789` | source-verified |
| Settled | comp claim | - | `workersCompClaimCents` | insurance/cash | Night snapshot | notice | `WORKER_COMP_CLAIM` | cash | `labour-management.ts:804-839`; `labor-system.ts:1024-1078` | source-verified |
| Settled | withheld pay | - | `settleWorkerPay` | escrow | Night | `withheldPayCents` | notice with `verify_task` | - | `engine/labor.ts:364-395`; `labor-system.ts:980` | source-verified |
| Observable | payable wall | `get_upcoming_obligations` | `upcomingObligationItems` | none | - | reads | wages/premiums | - | `finance/obligations-night.ts:93-112` | source-verified |

## Trace

- Amounts must be safe integers in `(0, wagesPayable]`; the default is the
  whole bill (`labor-payroll.ts:35-50`).
- The premium is `6%` of the covered share of the payment, posted as its own
  `insurance`/`cash` line; wages post `labor`/`cash` (`labor-payroll.ts:63-148`).
- A partial payment keeps the original due day, overdue days and assessed
  penalty so the wall does not reset; a cleared bill resets overdue days and
  the assessed high-water mark (`labor-payroll.ts:149-203`).
- Night ages the bill from the first unpaid day, quotes (never posts) the
  compounding penalty, and `payrollPenaltyNight` posts only the increment
  above the assessed total, then clamps the mark when the bill shrinks
  (`labor-system.ts:1032-1113`; `payroll-night.ts:97-177`).
- Comp claims are priced at Night from persisted accrual and coverage flags
  and posted to `insurance`/`cash` (`labor-system.ts:1024-1078`).
- `settleWorkerPay` withholds wages when `verify_task` stamped a failed
  critical review, into the single `withheldPayCents` seam (`labor.ts:364-395`).

## Findings

None at High. The `set_workers_comp` flag is a legitimate cost trade-off:
uncovered hands skip the 6% premium but pay the full claim schedule
(`labor-payroll.ts:226-284`; `labour-management.ts:825-839`).
