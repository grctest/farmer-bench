# Prompt: The shared-scheduler arbiter farmer

Audit of FarmBench under one systems lens: **multi-enterprise work orders are prioritized without starvation**. Re-derived from the current tree on 2026-12-29 with source tracing plus fixed-seed (`--seed 1`) short dispatcher/engine probes and the committed seed-1 reference artifact.

## Verdict

**Ready after fixes (2026-12-31): all arbitration defects flagged below are implemented and verified.**

- Priority sorting, preemption, selection and dispatch are real live paths, with observable `priority`/`enterpriseId`/`domain`, queue `fairness`, and a per-enterprise `schedulerFairness` aggregate in `get_observation` and `get_action_capacity`.
- The starvation escape is now enforced past the dispatch pass: `isStarvationProtected` prevents `preemptForHigherPriority`/`preemptQueuedOrder` from displacing a queue-age-promoted holder, and a steady priority-9 arrival every tick leaves a priority-0 order completing at 100% (seed-1 probe).
- `start_work_order` accepts `enterpriseId`, `domain`, `priority` and `dueDay`; crop orders default to a real `crop` enterprise bucket; `activate_work_order` queues a valid order when its requested machine, attachment or operator is bound; starvation promotions emit `STARVATION_PROMOTED` and persist per-enterprise counters.
- The whole-farm plan is explicitly a financial record only (tool description and `lat.md/runner-scripts.md` state that it never creates, queues or prioritizes work orders); the shared queue is seeded through `plant_field`, `manage_herd_work` or `start_work_order`.
- The reference-year generator now records `schedulerFairness` per attempt, but the committed `docs/reference/scripted-year-baseline.json` was not regenerated (365-day run limitation); see findings-and-fixes.md F7 for the comparability note.

Original audit verdict (2026-12-29, before the fixes): "Partially ready — arbitration is live, observable and settlement-real, but the starvation guarantee fails under steady higher-priority load."

## Evidence summary

*Original 2026-12-29 audit snapshot; post-fix status is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).*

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
