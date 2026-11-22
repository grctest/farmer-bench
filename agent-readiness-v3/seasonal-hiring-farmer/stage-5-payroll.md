# Stage 5 — Payroll (deadline, penalty math, comp premiums and claims)

## Intended behavior

Wages accrue daily, are due within a 7-day deadline, compound a late penalty, and carry a 6% workers-comp premium plus claims whose farm cost is the deductible when covered (full schedule otherwise). Intent is in `lat.md/machinery-labor.md#Hiring, morale, and comp` (`PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`, `workersCompPremiumCents`, `workersCompClaimCents`) and `lat.md/finance.md#Night settlement` / `#Ledger` for the posting path.

## What works now

- Accrual and settlement are real: `updateWorkerDay` adds pay to `payAccruedCents` (`src/farmbench/engine/labor.ts:67-88`); at Night `settleWorkerPay` moves it into `labour.wagesPayableCents` (`src/farmbench/engine/labor-system.ts:759-760,893-907`).
- `pay_payroll` is fully wired: it posts the wage debit to `labor`/credit to `cash`, posts a separate comp premium to `insurance`/`cash`, reduces `wagesPayableCents`, clears the due markers on full payment, and rejects partial or over-payment and insufficient cash (`src/farmbench/tools/registry/labor-payroll.ts:18-145`). Probe: `pay_payroll` on day 4 paid 30000c, premium 1800c, `remainingPayableCents: 0`, `coveredHands: 1`.
- The deadline and penalty are real and Night-only: the first unpaid Night stamps `payrollDueDay`, `payrollOverdueDays` ages by `daysBetweenStamps - PAYROLL_DEADLINE_DAYS` (`src/farmbench/engine/labor-system.ts:840-861`), and `payrollPenaltyNight` posts an incremental compounding `fines`/`cash` line guarded by `payrollPenaltyAssessedCents` to avoid double-posting (`src/farmbench/engine/finance/payroll-night.ts:15-89`). `payrollPenaltyCents` is convex in days overdue (`src/farmbench/engine/labour-management.ts:727-740`).
- Comp coverage is settable and claims settle: `set_workers_comp` flags a hand (`src/farmbench/tools/registry/labor-payroll.ts:150-205`, default covered at hire via `labor.ts:265-278`); Night injuries price `workersCompClaimCents` and post the farm-paid share (`deductible` when covered, full schedule otherwise) to `insurance`/`cash` with a `WORKER_COMP_CLAIM` notice (`src/farmbench/engine/labor-system.ts:668-717,793-839`).

## What is broken or missing now

- **SH-3 (High): the payroll deadline and bill are invisible to the agent.** `upcomingObligationItems` filters out items whose due ordinal precedes today (`src/farmbench/engine/finance/obligations-night.ts:63-75`); because the due date is stamped on the first accrual night, the unpaid wage item is dropped from day 2 onward despite its `overdue` flag (`:77-103`). Probe: 37000c payable on day 4 produced `get_upcoming_obligations.items: []` and `Observation.cashFlow.payableCents: 0`, so the high-severity finance alert never fires for wages. The agent must instead compute the deadline itself from raw state, which the public observation surface does not expose.
- **SH-7 (Low): premium undercharges partial pay runs and ignores head count.** `premiumCents` is `workersCompPremiumCents(amountCents)` gated on `coveredHands > 0`, i.e. 6% of the *amount being paid* if at least one hand is covered (`src/farmbench/tools/registry/labor-payroll.ts:50-60`). A partial payment therefore pays a proportionally smaller premium, and the rate does not scale with how many hands are actually covered. It is a real posting, just an approximate one; a full payment on an all-covered crew is correct.

## Exact fixes

- SH-3: see `stage-1-orientation.md` — emit a live `payroll-now` payable whenever `wagesPayableCents > 0` in `upcomingObligationItems`, bypassing the past-due ordinal filter; add a regression that a wage bill past its due day appears in `Observation.cashFlow` and raises the finance alert.
- SH-7: compute the premium on the covered share of the wage bill, e.g. `coveredPayroll = sum(employed && covered ? payAccruedCents : 0)` and `premiumCents = workersCompPremiumCents(min(amountCents, coveredPayroll))`, or charge the premium against total `wagesPayable` and track it as a separate payable. Add a test for a two-hand crew with one covered hand and a partial pay run.
