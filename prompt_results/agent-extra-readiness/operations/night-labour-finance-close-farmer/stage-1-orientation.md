# Stage 1 - Orientation

## What the agent can see

- **Pass order:** not a tool readout, but enforced and discoverable in source (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `tick.ts:33-50`) and described in `lat.md/simulation.md#Tick ordering`.
- **Delegation review state:** `Observation.reviewBacklog` with `criticalUnreviewed` count and `taskIds` (`src/farmbench/engine/observe.ts:2819-2823`, `:3934-3940`), a critical-unreviewed alert (`observe-views.ts:4337-4343`), `get_task_queue` and `verify_task` tools, and per-manager review fields (`observe.ts:1565`).
- **Payroll inputs:** `pay_payroll` reports `wagesPayableCents` and payroll due day (`src/farmbench/tools/registry/labor-payroll.ts:19-60`, `:149-185`); `labourManagement.payrollOverdueDays`/penalty fields are persisted in the Night snapshot (`labor-system.ts:1130-1150`); `payrollOverdueDays` reaches a worker view (`observe.ts:1556`).
- **Finance close:** finance reads through `get_upcoming_obligations` (`tools/registry/finance.ts:1010`), `get_credit_status` (`:1141`) and the observation cash-flow view; the Night settlement sequence is fixed in `finance-system.ts:171-205`.

## What works

The agent can see unreviewed critical work, its task ids, payroll payable and due dates before Night, which is what fail-closed review needs.

## What is missing

- Nothing in the observation states the pass order or that unreviewed critical work will be auto-failed at Night; the alert says "verify_task before Night", which is the right nudge but the consequence is implicit.
- The ranking exclusion for unreviewed work is not reflected anywhere the agent can see (F1).
