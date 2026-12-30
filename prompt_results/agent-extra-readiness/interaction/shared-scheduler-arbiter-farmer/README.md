# Prompt: The shared-scheduler arbiter farmer

Audit of FarmBench under one systems lens: **multi-enterprise work orders are prioritized without starvation**. Re-derived from the current tree on 2026-12-29 with source tracing plus fixed-seed (`--seed 1`) short dispatcher/engine probes and the committed seed-1 reference artifact.

## Verdict

**Partially ready — arbitration is live, observable and settlement-real, but the starvation guarantee fails under steady higher-priority load.**

- Priority sorting, preemption, selection and dispatch are real live paths, with observable `priority`/`enterpriseId`/`domain` and queue `fairness` in `get_observation`.
- `selectNextQueuedOrder` promotes the longest-waiting queued order after `STARVATION_WAIT_TICKS = 40`, but a same-tick `preemptForHigherPriority` pass immediately displaces that freshly activated low-priority order whenever any higher-priority queued order exists.
- A seed-1 probe with a priority-9 arrival every tick left a priority-0 order `queued` at 0% progress after 60 ticks.
- The whole-farm plan (`record_farm_plan`) is a financial record only and never feeds the shared queue; crop work orders carry `enterpriseId = fieldId`, not an enterprise identity.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| `sortWorkOrders` priority + enterprise round-robin | works, live | source-verified + probe (seed 1) |
| `preemptForHigherPriority` reachable from `runScheduler` | works, live | source-verified + probe (seed 1) |
| `selectNextQueuedOrder` uses comparator + enterprise | works | source-verified + probe (seed 1) |
| `runScheduler` live dispatch + settlement | works | source-verified + probe (seed 1) |
| Starvation escape survives live preemption | **broken** | probe (seed 1) |
| Whole-farm plan → queued orders | **missing** | probe (seed 1) |
| Crop order enterprise identity | **missing** (defaults to field id) | source-verified + probe (seed 1) |
| Generic `activate_work_order` queues on busy resource | **inconsistent** (returns `MACHINE_BUSY`) | probe (seed 1) |
| 365-day multi-enterprise year | **not run** (impractical: ~10 s+/simulated day) | committed seed-1 artifact only |

## Report contents

- [verification.md](verification.md) — verification method, probe commands and results, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- Stage documents:
  - [01-orientation.md](01-orientation.md)
  - [02-plan-intake.md](02-plan-intake.md)
  - [03-priority-sort.md](03-priority-sort.md)
  - [04-preemption.md](04-preemption.md)
  - [05-selection.md](05-selection.md)
  - [06-dispatch-loop.md](06-dispatch-loop.md)
  - [07-starvation-check.md](07-starvation-check.md)
  - [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- Docs read: `README.md`, the non-test `lat.md/` docs, focusing on `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/runner-scripts.md#Whole-farm planning and budgeting` and `lat.md/state-model.md#Active domains`.
- Source traced in `src/farmbench/engine/scheduler/work-orders.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/farm-plan.ts` and the work-order tool registry.
- Fixed-seed `--seed 1` probes: public tool surface (`createSession`/`invokeTool`) and direct `runScheduler`/`selectNextQueuedOrder` calls. Full 365-day dispatcher years were not run; see [verification.md](verification.md).
- Evidence classes: `source-verified` (file/symbol + live-caller chain), `probe-verified (seed 1)` (observed output), `artifact-verified` (`docs/reference/scripted-year-baseline.json`), `not verified`.
