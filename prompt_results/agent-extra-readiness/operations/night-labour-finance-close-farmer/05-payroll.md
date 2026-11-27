# Stage 5 — Payroll

## Question

Does `settleWorkerPay` consume reviewed delegation outputs and settle once per Night?

## Intended contract (docs)

`lat.md/finance-night.md#Insurance and payroll`: "payroll penalties accrue for late pay." `lat.md/machinery-labor.md#Labor`: "`settleWorkerPay` … gate availability" (published helper). `lat.md/finance.md#Night settlement` makes the Night order hash order. The audit prompt asks specifically whether pay is computed from reviewed state and once per night.

## What works

- `src/farmbench/engine/labor.ts#settleWorkerPay:91-99` is a real pure settlement: it returns `amountCents = worker.payAccruedCents` and a worker with `payAccruedCents: 0`. Its live caller is `src/farmbench/engine/labor-system.ts#createLaborSystem:771`, guarded by `if (!isNight) return next;` at `:768`, inside `state.labour.workers.map(...)` — so exactly **once per employed worker per Night**. P2 confirms `payAccruedCents 6000 → 0` and `wagesPayableCents 0 → 18000` across two Nights.
- Wage accrual itself is real and bound to the chore: `src/farmbench/tools/registry/labor.ts#assign_task:917` adds `plan.payCents` to `payAccruedCents`; `src/farmbench/engine/task-assignments.ts#planChore:796-799` derives it from effective hours and wage with overtime. Cash only moves when the agent calls `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:18-161`), matching the comment at `labor-system.ts:883-887`.
- The payroll-discipline loop is reachable: `pay_payroll` returns `INSUFFICIENT_FUNDS` before posting, works at partial `amountCents`, and sets `payrollOverdueDays` back to 0 when the bill clears.

## What is broken or missing for an AI agent

- **`settleWorkerPay` never reads review state.** Its signature is `(worker: WorkerState)` — no `task`, `reviewState` or `status`. The failure branch in `advanceDelegationNight` runs earlier in the same Night (`labor-system.ts:543` vs `:771`) but nothing flows between them. P2 is decisive: unreviewed/failed and reviewed/verified branches pay **identical** `wagesPayableCents 18000` and leave **identical** `cashCents 9936222` and `navCents 21152114`. The documented "fails closed" is not a payroll gate.
- **The payable is invisible to the agent from day 2.** With `wagesPayableCents 18000` at day 3, P8 shows `payrollDueDay:1` (the accrual day), `upcomingObligationItems(14)` and `(30)` both `items:[]`, and `get_upcoming_obligations` returns `totalCents:0`. `Observation.cashFlow.payableCents` is also 0 (P6c/P7). The only way to learn the bill exists is to know the `pay_payroll` tool name from the registry.
- **`pay_payroll`'s premium basis is stale after Night.** It computes `coveredPayCents` from `worker.payAccruedCents` (`:60-66`), which `settleWorkerPay` zeroed at Night, so the workers-comp premium falls back to the `coveredShare = 1` branch rather than the actual covered wages. The boundaries hold, but the priced premium no longer reflects the paid amount.
- **`settleWorkerPay` is re-exported on the public surface** (`src/farmbench/public/engine.ts:818`, `public/engine-operations.ts:61`) with no caller outside `labor-system.ts:771` — a published helper whose only effect is an internal clearing step.

## Fix

1. Change `settleWorkerPay` to accept reviewed delegation context, e.g. `settleWorkerPay(worker, failedCriticalHoursOrCents = 0)`, and have `createLaborSystem` pass the total accrued pay of tasks `advanceDelegationNight` just marked `failed`; escrow or burn that share so payroll/NAV move by review state. Add a `--seed 1` regression test asserting the two branches differ.
2. Set `payrollDueDay` to the deadline (`accrualDay + PAYROLL_DEADLINE_DAYS`) at `labor-system.ts:861`, or stop dropping past-due payroll rows in `upcomingObligationItems:72-75`, so `cashFlow`/`get_upcoming_obligations` show the bill.
3. In `pay_payroll`, derive `coveredShare` from the payable-to-be-paid (`amountCents` × each worker's share of `wagesPayableCents`) rather than `payAccruedCents`, and document the helper's internal-only status or drop it from the public barrel.

## Evidence citations

`--seed 1` probes P2, P6c, P7, P8 (README table); `src/farmbench/engine/labor.ts#settleWorkerPay:91-99`, `#updateWorkerDay:70-88`; `src/farmbench/engine/labor-system.ts#createLaborSystem:768-773`, `:856-887`; `src/farmbench/tools/registry/labor.ts#assign_task:835-943`; `src/farmbench/engine/task-assignments.ts#planChore:654-841`; `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll:18-161`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems:55-103`; `src/farmbench/public/engine.ts:818`.
