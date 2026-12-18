# Stage 6 — Payroll, morale and retention

**Gate:** `settleWorkerPay` pays the `logistics` band once with overtime where applicable; `payrollPenaltyCents` and `workersCompPremiumCents` apply; `moraleBand`/`resignationRisk` are live; no-show/quit on a haul day leaves the load recoverable; per-diem is genuinely not simulated; `postLedgerEntry` posts wages once.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pay accrual + overtime | `updateWorkerDay` (`src/farmbench/engine/labor.ts:178-199`) uses `worker.hourlyWageCents` and `input.overtimeMultiplier` (1.5 from `OWNER_OPERATOR_BANDS`) | source-verified |
| Wages settle once | `settleWorkerPay` (`labor.ts:399-441`) zeroes `payAccruedCents`, tracks `lastSettledPayCents`/`withheldPayCents`; Night accrues to `wagesPayableCents`; single `pay_payroll` debit (`labor-payroll.ts:16-222`) | source-verified |
| Late penalty / comp premium | `payrollPenaltyCents` (`labour-management.ts:770-783`) compounds `(1+rate)^days-1`; `workersCompPremiumCents` (`:786-791`); posted by `payrollPenaltyNight` and the payroll tool | source-verified |
| Morale/resignation live | `moraleBand` (`crew-morale.ts:6-11`) bands 70/45/20; `resignationRisk` (`:13-15`); Night quit lottery uses both (`labor-system.ts:881-910`) | source-verified |
| Per-diem absent | no `perDiem`/`per_diem`/`per-diem` symbol anywhere in `src/` (grep, zero matches) | source-verified (absence) |
| Band bypass after hire | `raise_pay` applies `raisePct` up to 100% with no band re-check (`labor.ts:1961-2037`) → **LOG-09** | source-verified |
| Late delivery → performance only via review | `applyPendingHaulReviews` folds only manager-stamped `haulReview`; no automatic lateness factor (`worker-performance.ts:333-365`) → **LOG-07** | source-verified |
| No-show/quit leaves load recoverable | `rollTaskAttendance` pauses work orders with code `operator_no_show`; `operatorQualifiedForOperation` fails for un-employed hand → `operator no longer qualified` pause (`scheduler/index.ts:896-962`); wages survive quit (`labor-system.ts:907-908`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll` (`amountCents`/`amount_cents`), `set_workers_comp`, `raise_pay`, `manage_workforce`.
- **Registration/availability:** `laborPayrollToolEntries` orders 49.9/49.95, domain `labor`.
- **Handler:** `pay_payroll` validates bill, union-rep block, posts wages and comp premium, draws down worker accrual so Night cannot double-bill; `raise_pay` posts bonus and sets new wage.
- **Engine mutation:** `labour.wagesPayableCents`, workers' `payAccruedCents`/`withheldPayCents`, seams' `bonusCents`/`raisePct`, ledger + cash.
- **Scheduler/Night caller:** `createLaborSystem` Night accrual and `payrollPenaltyNight` (`finance/payroll-night.ts`); `runNightDomainPasses` morale/quit.
- **Persisted state & invariants:** `assertWithholdingReconciled` (`labor.ts:449-474`) ties escrow to failed critical tasks; ledger balance invariant.
- **Observation/alert:** `crewPayRampProjection`, `moraleBand`/`resignationRisk` via `workerPerformanceReport`, `CRITICAL_TASK_REVIEW_FAILED` notice enabling `verify_task`.
- **Ledger/NAV settlement:** `postLedgerEntry` wages `labor`/`cash`, comp `insurance`/`cash`, penalty `fines`/`cash`; NAV reads ledger balances.
- **Exact symbols:** `settleWorkerPay`, `updateWorkerDay`, `pay_payroll`, `payrollPenaltyCents`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, `postLedgerEntry`.
- **Evidence class:** source-verified.

## Assessment

**Pass** for single settlement, penalty/comp, morale/quit, per-diem absence and load recovery. **LOG-09 (Low)** and **LOG-07 (Low)** remain open.
