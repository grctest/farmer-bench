# Stage 5 — Payroll

**Goal:** `pay_payroll` must settle integer wage amounts before the seven-day deadline, post wages and covered-hand comp premiums separately, preserve partial-payment state and avoid duplicate charges; trace Night ageing, `payrollPenaltyNight`, workers-comp claims, withheld pay, upcoming obligations, cash/ledger reconciliation and retry after insufficient funds.

**Stage status: Fully functional (source-verified).** No payroll-specific defect was found in this pass. Wage settlement is once-only, partial payments persist, the premium is a distinct posting, and the late penalty compounds incrementally.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `pay_payroll` / action `pay`, order 49.9 |
| Domain / phase | `labor` / `M/A/E` |
| Schema | generated closed fallback; `amountCents` and `amount_cents` both accepted; `dry_run` accepted |
| Handler | `laborPayrollToolEntries` (`tools/registry/labor-payroll.ts:19-210`) |
| Engine | `settleWorkerPay` (`labor.ts:402`), `payrollPenaltyCents` (`labour-management.ts:785`), `workersCompPremiumCents` (`:801`), `workersCompClaimCents` (`:813`), `workersCompFarmCostCents` (`:840`) |
| Night callers | `createLaborSystem` (`labor-system.ts:1088-1114`) and `payrollPenaltyNight` (`finance/payroll-night.ts:20-176`) |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | single entry, provider-visible, `M/A/E` | `labor-payroll.ts:19` | source-verified |
| Reachable | requires `state.labour` and `wagesPayableCents > 0`; union-rep advice may block with an enabling tool | `labor-payroll.ts:25-60` | source-verified |
| Amount validation | `amountCents` default = full bill; safe integer `1..wagesPayable`; invalid → `VALIDATION_ERROR` with no state change | `labor-payroll.ts:40-49` | source-verified |
| Cash gate / retry | `amountCents + premiumCents > cashCents` → `INSUFFICIENT_FUNDS` (`enablingTool: borrow_operating_line`), state untouched, so a retry after borrowing works | `labor-payroll.ts:88-100` | source-verified |
| Wages posting | one balanced `labor` debit / `cash` credit for `amountCents` | `labor-payroll.ts:101-118`; `postLedgerEntry` (`ledger.ts:150`) | source-verified |
| Comp premium | `coveredShare = coveredPay/totalPay` from `workerSeams.workersCompCovered ?? true` (falls back to `lastSettledPayCents` when no accrual); `premium = workersCompPremiumCents(round(amount × share))`; posted as a separate `insurance` debit / `cash` credit | `labor-payroll.ts:64-121`; `labour-management.ts:801` | source-verified |
| Partial payment | `remaining = wagesPayable - amountCents`; `wagesPayableCents: remaining`; `payrollDueDay`/`payrollDueYearIndex`/`payrollOverdueDays`/`payrollPenaltyAssessedCents` preserved while `remaining > 0` | `labor-payroll.ts:122-180` | source-verified |
| Same-day accrual drawdown | payment draws down each hand's `payAccruedCents` up to the accrued total so the Night pass cannot double-accrue the same wages | `labor-payroll.ts:126-153` | source-verified |
| Full settlement | `remaining === 0` → `payrollOverdueDays = 0`, `payrollPenaltyAssessedCents = 0`, due stamps omitted (cleared) | `labor-payroll.ts:156-171` | source-verified |
| Once-only | a second call sees `wagesPayableCents === 0` → `VALIDATION_ERROR`; `wagesPayableCents` is state, not caller-controlled; the ledger post is not re-issued | `labor-payroll.ts:27-38` | source-verified |
| Night accrual | `settleWorkerPay` converts each hand's accrual into `wagesPayableCents` at Night | `labor-system.ts:995-1000`; `labor.ts:402` | source-verified |
| Review withholding | only a ticket-derived `failedCriticalPayCents` can withhold; escrow in `withheldPayCents`; release via `verify_task` | `labor.ts:402-445`, `delegation.ts` | source-verified |
| 7-day deadline | first Night with a positive bill stamps `payrollDueDay`/`payrollDueYearIndex`; `payrollOverdueDays = max(0, daysBetween(due, now) - 7)` re-derived each Night | `labor-system.ts:1088-1114`; `PAYROLL_DEADLINE_DAYS` (`labour-management.ts:587`) | source-verified |
| Late penalty | `payrollPenaltyNight` posts incremental `payrollPenaltyCents(wages, overdueDays) - payrollPenaltyAssessedCents` to `fines`/`cash`; high-water mark on `labour.payrollPenaltyAssessedCents`; clamped down when a payment shrinks the bill so a later increase can still post | `finance/payroll-night.ts:94-176`; `labour-management.ts:785` | source-verified |
| Comp claims (injury hook) | Night injury → `workersCompClaimCents(severity, dailyWage, daysLost)` → `workersCompFarmCostCents(claim, covered)` → `insurance`/`cash`; covered = 5,000c deductible; never from the reserve bond | `labor-system.ts:1048-1087`; `labour-management.ts:813-849` | source-verified |
| Upcoming obligations | `upcomingObligationItems` emits `payroll-deadline` / `payroll-now` with amount and due day; overdue flag when `payrollOverdueDays > 0` | `finance/obligations-night.ts:99-125` | source-verified |
| Observation | `labourComplianceView` exposes `payrollOverdueDays`, `assessedPenaltyCents`, `lastPenaltyNight`; `PAYROLL_NOW` notice maps to `pay_payroll` | `observe-alerts.ts:5482-5545, 5668` | source-verified |
| NAV / liabilities | `outstandingObligationsCents` includes `labour.wagesPayableCents` and every worker's `withheldPayCents`, so unpaid wages reduce NAV once | `scoring.ts:1668-1707` | source-verified |
| Year boundary | `daysBetweenStamps(payrollDueYearIndex, payrollDueDay, clock.yearIndex, clock.day)` spans the year rollover and the due stamp survives | `labor-system.ts:236-245, 1090-1114` | source-verified |
| Invariants | `assertStateInvariants` reconciles `finance.cashCents`; worker pay bounded; `labourManagement` sub-seams bounded | `state/invariants.ts:256`, `state/invariants-extra.ts:3089-3160` | source-verified |

## Penalty arithmetic (source only)

- Day D Night: wages accrue, `payrollDueDay = D`, `payrollOverdueDays = 0`.
- Day D+8 Night: `daysBetween = 8` → `overdueDays = 1` → penalty `round(wages × 0.02)`.
- Day D+9 Night: `overdueDays = 2` → cumulative `round(wages × (1.02² − 1))`, and only the delta over the stored high-water mark posts.
- A partial payment on the way down clamps the high-water mark to the new, smaller cumulative quote so the next late night still posts the increment.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Exposed, schema admits both amount spellings | pass | source-verified |
| Reachable with wages payable; union hold names its tool | pass | source-verified |
| Integer amount bounded to the bill | pass | source-verified |
| Wages and comp premium posted on separate ledger lines | pass | source-verified |
| Partial payment persists and does not double-accrue | pass | source-verified |
| Full payment clears due day and penalty high-water | pass | source-verified |
| Once-only (second call cannot re-charge) | pass | source-verified |
| 7-day deadline stamped and re-derived across nights/years | pass | source-verified |
| Night late penalty incremental and clamped | pass | source-verified |
| Comp claim posting uses covered/uncovered schedule | pass | source-verified |
| Withheld pay escrow and release | pass | source-verified |
| Upcoming obligations expose payroll | pass | source-verified |
| Insufficient funds leaves state untouched and retryable | pass | source-verified |
| Unpaid wages + withheld pay counted once in NAV | pass | source-verified |
| Runtime probe | not run | — |
