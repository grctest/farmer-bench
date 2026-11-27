# Stage 1 — Orientation

Question: does the agent see the night-pass order, delegation review state and payroll inputs before Night?

## What works [source-verified]

- `lat.md/finance.md#Night settlement` documents the fixed composer order, and `src/farmbench/engine/finance-system.ts#createFinanceSystem:89-152` implements it as a literal sequence of calls (source of truth). `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` fixes the sixteen slot names: `scheduler`, `agronomy`, `livestock`, …, `labor` (slot 10), `markets`, …, `finance` (slot 14), `scoring`, `observation`.
- Review state is readable: `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` registers `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue` at orders 112–120.5 (`lat.md/tool-catalog.md#Machinery and labor`); `get_delegation_status` reports supervisors and lifecycle tasks derived from `delegationView`.
- Payroll inputs are visible: `get_upcoming_obligations` aggregates wages payable with the other payables through `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`lat.md/finance.md#Obligations, tax, and bankruptcy`), and `get_worker_performance` publishes review discipline via `delegationQuality` (`lat.md/machinery-labor.md#Worker performance and coaching`).

## What is broken or missing [source-verified]

- **F3** — no tool publishes the *actual* pass order. `createFinanceSystem` and `CANONICAL_SYSTEM_ORDER` are source literals; `get_night_status`-style read does not exist. An agent cannot verify from the public surface that finance ran after labor, or that tax audit was swapped with patronage on day 365 (`finance-system.ts:114-132`).
- Task review state is per-task; there is no consolidated "critical unreviewed items" count in the work-order/observation view, so the agent must page `get_task_queue` and infer `critical` from `TASK_KIND_SPECS` (`src/farmbench/engine/task-assignments.ts`).

## Fix

Add a read-only `get_night_passes` tool that projects `CANONICAL_SYSTEM_ORDER` plus the finance composer slot names and the day-365 exception from the same arrays/function used by the engine. Add a `criticalUnreviewed` count to `get_delegation_status` derived from `TASK_KIND_SPECS[task.kind].critical && task.reviewState === undefined`.
