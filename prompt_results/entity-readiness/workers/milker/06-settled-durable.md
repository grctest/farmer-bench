# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Milker paid from hired band, no milker band | `updateWorkerDay` accrues `milkingWageHours * worker.hourlyWageCents` (`registry-livestock.ts:1813-1823`); band set at hire from `ROLE_WAGE_BAND[role]` (`registry/labor.ts:432-486`); no `milker` role/band | source-verified |
| Two-phase wage settlement | Night `settleWorkerPay` folds `payAccruedCents` into `wagesPayableCents` (`labor-system.ts:959-984`); `pay_payroll` is the single cash debit and draws down accrual to prevent double-billing (`registry/labor-payroll.ts:25-220`) | source-verified |
| Overtime, penalties, comp | `dailyLaborCycle` overtime multiplier (`labor-system.ts:164-196`); `payrollPenaltyNight` incremental fine (`lat.md/finance-night.md`); `payrollPenaltyCents`/`workersCompPremiumCents` (`labour-management.ts:770,786`, charged at `labor-payroll.ts:98-101`) | source-verified |
| Morale/retention live | `moraleBand`/`resignationRisk` (`crew-morale.ts:6-15`) called in `worker-performance.ts:391-392` and in Night quit roll `labor-system.ts:881-909` | source-verified |
| Performance/coaching/autonomy live | `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy` (`worker-performance.ts:42,139,170,198`) exposed by `laborPerformanceToolEntries`; `advanceWorkerPerformanceNight` folds tasks once | source-verified |
| Milk quality priced once at settlement | collect stamps `netPriceMultiplier`/SCC/components on the lot (`registry-livestock.ts:2019-2023,2061-2069`); sale reads `settledMilkPricingFromLots` (`registry-livestock-sales.ts:348-390,962-963`) | source-verified |
| NAV includes milk inventory and wage liability | `computeNav` inventory sum `scoring.ts:771-772`; scheduled payables include `labour.wagesPayableCents` `scoring.ts:1583`; dual-basis `scoreFarmRun` `scoring.ts` | source-verified |
| Invariants and snapshots | `assertStateInvariants` hub on Night close and snapshot reads (`lat.md/simulation.md`); ledger balanced (`ledger.ts#assertLedgerBalanced`); worker seam id check `invariants-extra.ts:1792-1799`; herd milk fields `invariants-livestock.ts:93-131` | source-verified |
| Seam-only specialty persistence caveat | replay preserves the seam (part of `FarmState`), but no invariant ties it to an employed/skilled worker — MILK-01 | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll` (amount aliases `amountCents`/`amount_cents`, default full bill), `set_workers_comp`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`; `manage_workforce action=spend_limit|status` for authority/seam reads.
- **Registration and availability:** `laborPayrollToolEntries` at orders 49.9/49.95, `laborPerformanceToolEntries` at 49.51–49.54 and get/read; all domain `labor`, phase `M/A/E`; read performance tool exposes grade in observation.
- **Handler:** `pay_payroll.invoke` → shared `postLedgerEntry` to `labor`/`cash` plus `insurance`/`cash` premium, clears accrual; `set_workers_comp` → `upsertWorkerSeam`; performance actions → `worker-performance.ts` helpers.
- **Engine mutation:** `labour.wagesPayableCents`, worker `payAccruedCents`/`lastSettledPayCents`/`withheldPayCents`, worker seam `workersCompCovered`/`performanceScore`/`reviewThreshold`/`autoVerify`, ledger entries, `finance.cashCents`.
- **Scheduler/Night caller:** `createFinanceSystem`'s payroll/penalty passes and `createLaborSystem`'s night pay accrual run inside `runTick`'s canonical order (`systems.ts:131-193`, `lat.md/finance-night.md`); `payrollPenaltyNight` charges compounding lateness once per increment.
- **Persisted state and invariants:** `LabourState` deadline fields (`labor.ts:134-147`), ledger once-keys, `assertWithholdingReconciled` (`labor.ts:449-474`), coop/covenant/deferred-call invariants (unrelated to milker but share the hub).
- **Observation/alert:** `get_upcoming_obligations` reports the wage payable wall; `Observation.cashFlow` includes it; `CRITICAL_TASK_REVIEW_FAILED` notice at `labor-system.ts:968-981`; `get_worker_performance` publishes tier/delegation quality and `moraleBand`/`resignationRisk` (`worker-performance.ts:368-392`).
- **Ledger/NAV settlement:** balanced postings only; a second `pay_payroll` with no payable returns `VALIDATION_ERROR` (no cash move); collect's inventory posting is ledger-neutral with quality applied at sale, so no compounding; NAV counts milk lots as inventory and unpaid wages as a liability.
- **Exact symbols:** `settleWorkerPay`, `payrollPenaltyCents`, `workersCompPremiumCents`, `pay_payroll`, `moraleBand`, `resignationRisk`, `workerPerformanceTier`, `setAutonomyPolicy`, `settleWorkerPay`, `postLedgerEntry`, `scoreFarmRun`, `computeNav`, `assertStateInvariants`, `assertWithholdingReconciled`.
- **Evidence class:** source-verified; no year-boundary runtime probe.

## Section-3 stages covered

Stage 6 (payroll/morale/retention) — present; Stage 8 (performance/coaching/autonomy) — live on the worker seam but not consulted by `collect` (no health-sensitive parlor review exists); Stage 12 (invariants/settlement) — structurally present.

## Assessment

**Pass** for settlement/durability structure: wages post once from the hired band, penalties/comp are priced, unpaid wages and milk inventory enter NAV, and the invariant/snapshot gate covers the seams that the milker uses. Carried caveat: MILK-01 (specialty only on the seam, not backed by an invariant) remains a hidden-state weakness; no runtime year rollover was re-probed.
