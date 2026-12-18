# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

**Section-3 stages covered:** 6 (payroll/morale/retention settlement), 12 (invariants/durability part).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Worker day/pay accrual | `labor.ts#updateWorkerDay` L177–199 — role-band wage × hours + overtime multiplier; `workerAvailable` L499–510 | source-verified |
| Wage settlement/withholding | `labor.ts#settleWorkerPay` L399–441 — `reviewState` gate, `withheldPayCents`, `lastSettledPayCents`; `failedReviewWithholdingCents` L476–495 | source-verified |
| Two-phase payroll | `labor-system.ts#createLaborSystem` L963–968 accrues `wagesPayableCents`; L1102–1145 quotes `payrollPenaltyCents`/`workersCompPremiumCents`; `labor-payroll.ts#pay_payroll` L19–198 single cash debit | source-verified |
| Penalty/comp | `labour-management.ts#payrollPenaltyCents` L770–783 compounding `(1+rate)^days-1`; `#workersCompPremiumCents` L786–791; `#workersCompFarmCostCents` L825–834 | source-verified |
| One-posting ledger guards | `ledger.ts#postLedgerEntry` L150; `#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry`; `care.ts#careTaskClaimedThisTick`/`#careTaskClaimedThisDay` L~500; `workforce.ts#nextDutyCompletionId` L307–317 | source-verified |
| Year-boundary ordinals | `core/calendar.ts#absoluteRunDay`/`#DAYS_PER_CROP_YEAR` 365; `workforce.ts` uses `yearIndex*365+day` for duty/cert stamps; `clock.ts#advancePhase` rolls yearIndex | source-verified |
| Duty seam invariants | `state/invariants-extra.ts#assertStandingDutiesState` L1744+ (caps, ids, status); `invariants.ts` L97/L156; worker specialty whitelist L1793–1794 | source-verified |
| Scoring/NAV | `scoring.ts#scoreFarmRun` L1291 recomputes NAV from ledger accounts; `ledger.ts#accountBalanceCents` | source-verified |
| Night cost bypass residue | `workforce.ts#advanceStandingDuties` L760–762 no `CARE_EXPENSE_ACCOUNTS` posting; day path `animal-care.ts` L586–615 posts cost+reserve | source-verified |

## Trace

- **Public tool/action & schema:** `pay_payroll`, `manage_workforce {action:'spend_limit'|'run_round'}`, `borrow_operating_line`, `verify_task`, `get_farm_status`/NAV reads.
- **Registration/availability:** `pay_payroll` M/A/E; `manage_workforce` M/A/E; settlement also runs unconditionally at Night in `createLaborSystem`.
- **Handler → engine mutation:** `pay_payroll` debits `cash`, clears `wagesPayableCents` (draws down `payAccruedCents` for same-day calls), posts comp premium; `settleWorkerPay` zeroes `payAccruedCents`, sets `lastSettledPayCents` and `withheldPayCents`.
- **Scheduler/Night caller:** Night `createLaborSystem` settles wages, posts injury comp claims, quotes late penalty and comp premium; `runNightDomainPasses` (L520–552) advances performance/delegation/performance seams; `assertStateInvariants` runs at Night close (`facade.ts#endPhase`, per `simulation.md`).
- **Persisted state/invariants:** `LabourState.wagesPayableCents/payrollDueDay/payrollOverdueDays/payrollPenaltyAssessedCents`; `WorkerState.payAccruedCents/withheldPayCents`; `StandingDutiesState.completions`; all bounded and validated.
- **Observation/alert:** withholding notice `CRITICAL_TASK_REVIEW_FAILED`; payroll deadline notices; `get_worker_performance` `withheldPayCents`; `standingDutyAlerts`.
- **Ledger/NAV:** `postLedgerEntry` balanced debit/credit; `accountBalanceCents` recomputes `finance.cashCents` from the journal so NAV reads persisted truth; care-cost posting happens on day paths but **not** on the Night roster path (STK-01), leaving NAV optimistic by the skipped supply cost.
- **Exact symbols:** `updateWorkerDay`, `settleWorkerPay`, `pay_payroll`, `payrollPenaltyCents`, `workersCompPremiumCents`, `postLedgerEntry`, `accountBalanceCents`, `assertStandingDutiesState`, `scoreFarmRun`, `advanceStandingDuties`.
- **Evidence class:** source-verified (all rows); no runtime probe — persistence across a real tick/year boundary was not re-probed.

## Assessment

**Partial.** Wages, withholding, payroll penalties, comp claims and NAV post once through canonical ledger helpers, and specialty/duty seams are validated at the invariant gate and keyed by absolute day so they survive year rollover. **STK-01** makes settlement incomplete for Night duty-supported care: the health effect and care ledger are persisted, but the advertised supply cost is never debited, so NAV is optimistic relative to the same care done through `husbandry_task` during the day.

## Findings raised here

STK-01 (High). No other settlement defect was found in current source.
