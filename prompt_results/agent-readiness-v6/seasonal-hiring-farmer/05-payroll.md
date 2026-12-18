# Stage 5 — Payroll

**Persona action:** pay integer wages before the 7-day deadline, keep wages and covered-hand comp premiums as separate lines, preserve partial-payment state, avoid double charges, recover from insufficient funds.

**Stage verdict:** **Fully functional.** `pay_payroll` settles once per call with a real ledger pair for wages and a distinct `insurance` line for the comp premium, supports partial payment, clears same-day accrual to prevent a second Night payable, and the Night composer ages the bill and posts only the incremental compounding penalty. Retry paths and reconciliation are present. No open high-severity finding is specific to this stage.

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `pay_payroll` (`tools/registry/labor-payroll.ts:15-223`), `action: 'pay'`, `phase: 'M/A/E'`, single registration; schema admits `amountCents`/`amount_cents`. |
| Reachable | Pass | Requires `state.labour` and `wagesPayableCents > 0`; on the opening owner-only farm there is no bill, which is correct. Insufficient funds returns `INSUFFICIENT_FUNDS` + `borrow_operating_line`. |
| Executed | Pass | `validateToolArgs` → handler posts via `postLedgerEntry` (`:113-148`); dispatcher commits once; no Night double-post. |
| Effective | Pass | Wages debit `labor`/credit `cash`; premium debits `insurance`/credit `cash`; `wagesPayableCents` reduced; `payAccruedCents` cleared so Night cannot re-accrue the same pay. |
| Observable and recoverable | Pass | Returns `paidCents`, `premiumCents`, `remainingPayableCents`, `coveredHands`, `payBasisCents`, `reviewWithheldCents`; `PAYROLL_NOW`, `PAYROLL_LATE_PENALTY`, `CRITICAL_TASK_REVIEW_FAILED` notices with enabling tools. |
| Settled and durable | Pass | Cash recomputed from ledger; `payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents` persist across ticks/years; the assessed high-water mark is clamped when the bill shrinks (`payroll-night.ts:156-174`). |
| Repeatable and economical | Pass | Partial payments accumulate; a second call pays only the remaining bill; the late penalty is incremental `cumulative - assessed` so it never double-posts. |

## Complete trace

- **Public tool / exact schema:** `pay_payroll`, order 49.9, domain `labor`, action `pay`, phase `M/A/E`, `description` names the 7-day deadline and distinct comp line (`labor-payroll.ts:19-24`). Handler reads `amountCents`/`amount_cents` (`:35-39`), default = full `wagesPayable`.
- **Registration & availability predicate:** single entry; no `available`, no `prerequisite`; `providerVisibleTools` includes it; `normalizeToolArgKeys` mirrors `amount_cents`.
- **Handler → engine mutation:** guards `state.labour === undefined || wagesPayable <= 0` (`:27-34`), amount integer `0 < amount <= wagesPayable` (`:40-50`), `unionRepLabourBlock` (`:51-62`), covered-share math from `workerSeams.workersCompCovered` and current accrual with last-settled fallback (`:63-101`), cash check including premium (`:103-112`), wage ledger (`:113-129`), premium ledger (`:130-148`), partial remaining (`:149`), accrual clearing `min(paid, accrued)` per worker (`:153-168`), deadline field preservation/reset (`:170-201`).
- **Scheduler / Night caller:** Night labour pass accrues pay to wages (`labor-system.ts:963-967,1143-1148`) and stamps `payrollDueDay`/`payrollOverdueDays` using `daysBetweenStamps(...) - PAYROLL_DEADLINE_DAYS` (`:1064-1085`); the 7-day deadline is `labour-management.ts#PAYROLL_DEADLINE_DAYS:572`. Finance composer calls `payrollPenaltyNight` (`finance-system.ts:162-163`) which posts the incremental compounding fine (`finance/payroll-night.ts:94-155`, curve `labour-management.ts#payrollPenaltyCents:770-783`). The reserve bond never pays fines (`payroll-night.ts:23-24`).
- **Persisted state and invariants:** `labour.wagesPayableCents`, `labour.payrollDueDay/YearIndex`, `labour.payrollOverdueDays`, `labour.payrollPenaltyAssessedCents`, `worker.payAccruedCents`, `worker.lastSettledPayCents`, `worker.withheldPayCents`, `ledger`, `finance.cashCents`. One withholding release path exists (`labor-system.ts:651-666`, LCF-01 resolved).
- **Observation / alert:** `PAYROLL_NOW` (`labor-system.ts:1089-1101`, enabling tool `pay_payroll` via `observe-alerts.ts:4504`), `PAYROLL_LATE_PENALTY` (`payroll-night.ts:140-153`), `PAYROLL_LATE_PENALTY`/`LABOUR_FILING_UNFILED` read by `labourComplianceObservation` (`observe-alerts.ts:4358-4384`); `get_upcoming_obligations` includes the wages payable wall.
- **Ledger / NAV settlement:** wages (`labor`→`cash`) and premium (`insurance`→`cash`) post once each per call; unpaid wages remain an obligations NAV liability (`scoring.ts:1583`); late fines post to `fines`/`cash` once per increment. `assertLedgerBalanced` guards every state check.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Deadline 7 days, penalty `(1+0.02)^d - 1` | source-verified | `labour-management.ts:572,575,770-783` |
| Wages and comp premium posted as separate balanced lines | source-verified | `labor-payroll.ts:113-148` |
| Partial payment preserves remaining payable and due stamp | source-verified | `labor-payroll.ts:149-201` |
| Same-day accrual cleared to prevent double payable | source-verified | `labor-payroll.ts:150-168`; `lat.md/machinery-labor.md:45` |
| Night ages bill; finance posts incremental fine only | source-verified | `labor-system.ts:1064-1085`; `finance/payroll-night.ts:94-155`; `finance-system.ts:162-163` |
| Insufficient funds is non-destructive with enabling tool | source-verified | `labor-payroll.ts:103-112` |
| Unpaid wages in obligations NAV | source-verified | `scoring.ts:1551-1583` |

Runtime behavior was **not re-probed**; no claim that a payroll call succeeded at runtime.
