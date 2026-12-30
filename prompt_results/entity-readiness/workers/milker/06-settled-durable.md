# 06 — Settled and durable

Cash, receivables, inventory and NAV post once; invariants and snapshots survive
the next tick, phase and year boundary; scoring includes the relevant assets and
liabilities.

Evidence class: **source-verified**.

## Evidence matrix

| Settlement | Source | Symbol | Evidence |
|---|---|---|---|
| Milk lot | collect posts a balanced `inventory` debit / `livestock_sales` credit at catalog value; the component/SCC multiplier is applied once at `sell_product` settlement and persisted on the lot | `tools/livestock/registry-livestock.ts#collectLivestock`; `engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Wage accrual | `updateWorkerDay` adds `paidHours * hourlyWageCents` to `payAccruedCents` | `engine/labor.ts#updateWorkerDay` | source-verified |
| Payroll settlement | Night `settleWorkerPay` moves accrual to `wagesPayableCents` (and withholds only a task-derived failed-critical amount); `pay_payroll` is the single cash debit | `engine/labor-system.ts#createLaborSystem`; `engine/labor.ts#settleWorkerPay`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | source-verified |
| Wage liability in NAV | `wagesPayableCents` is included in the scoring payables bucket | `engine/scoring.ts` (payables) | source-verified |
| Payroll penalty / comp | `payrollPenaltyCents` compounds the overdue bill; `workersCompPremiumCents(wagesPayable)` quoted at Night; injury claims post to insurance/cash | `engine/finance/payroll-night.ts`; `engine/labor-system.ts` | source-verified |
| Persisted specialty | `workerSeams[].specialty` survives across ticks; validated by `assertStateInvariants` (`isWorkerSpecialtyId`) | `engine/state/invariants-extra.ts` | source-verified |
| Persisted herd clocks | `milkingWagePaidOrdinal`, `milkingsToday`, `missedMilkings`, `lastMilkingOrdinal`, `tankTempC`, `scc`, `mastitis`, `milkingsPerDay` are validated by livestock invariants (`milkingsToday` integer ≥ 0, `milkingsPerDay` 2 or 3, `milkingQueued` boolean) | `engine/state/invariants-livestock.ts` | source-verified |
| Year boundary | `workerSeams` and herd fields are plain state; no rollover clears them; `milkingsPerDay`/`specialty` persist into the next year | `engine/scenario.ts`, `engine/state/*` | source-verified |
| Snapshot/hash | `assertStateInvariants` / `assertSummaryInvariants` run on every tick unless a benchmark harness disables the full hub | `engine/tick.ts#runTick` | source-verified |

## Defects

- **MILK-11 (Low):** the day wage is charged once but for the whole scheduled
  day, so a session that is never run is still paid.

## Stage verdict

**Settled and durable** (source-verified).
