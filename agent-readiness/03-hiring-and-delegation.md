# 03 — Hiring, delegation, and getting work done by others

Intent: `lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/tool-catalog.md#Machinery and labor`.

## What the code provides

| Tool | Registration / handler | What it does |
|---|---|---|
| `hire_worker` | `src/farmbench/tools/registry/labor.ts:64-331` (ungated) | Appends a real `WorkerState`, sets up worker seam, posts hire cost, mutates cash (`:242-312`) |
| `assign_task` | `labor.ts:466-773` | Gated by an employed hand; owner is the default manager, **a foreman is not required** (`:533-544`); requires non-empty instruction, 4-word/16-char minimum (`src/farmbench/engine/task-assignments.ts:133-136,580-590`) |
| `pay_payroll`, `set_workers_comp` | `src/farmbench/tools/registry/labor-payroll.ts:14-211` | Payroll and compensation |
| `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | `src/farmbench/tools/registry/labor-performance.ts:18-105` | Rolling work-quality score, feedback, review threshold (`set_autonomy_policy` needs a foreman: `src/farmbench/engine/worker-performance.ts:166-172`) |
| `manage_workforce` | `src/farmbench/tools/registry/workforce.ts:30-177` | Specialties, certifications, spend limits, standing duties |
| `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `delegate_work_order` | `src/farmbench/tools/registry/delegation.ts:24-277` | Supervisor hierarchy and lifecycle-task review; all mutations gated by an employed worker |
| `get_delegation_status` | `src/farmbench/tools/registry/advanced-systems.ts:139` | Reports supervisors and lifecycle tasks |

All of these exist and are wired; none of the delegation tools named in `lat.md/tool-catalog.md:35`, `lat.md/machinery-labor.md:53,59` or `lat.md/scheduler.md:55` are missing.

## Works

- **Hiring from zero works.** No gate blocks `hire_worker`; headcount cap 10, roles include `foreman`, skill and wage bands come from the labor catalog (`labor.ts:72-118`), and a fresh farm's observation explicitly hints at the tool (`src/farmbench/engine/observe.ts:634`).
- **Delegation from zero works.** The owner is always a valid supervisor (`src/farmbench/engine/delegation.ts:45-46`), so a single hired hand is enough to use `assign_task` and the review lifecycle. Vague instructions are penalized with a 1.5× effective-hours surcharge, not blocked (`src/farmbench/engine/task-assignments.ts:628,672`).
- **Work-order delegation works with real constraints.** `delegate_work_order` hands a queued order to a qualified hand; the scheduler still owns progress, fuel and wear, and emits `WORK_ORDER_REASSIGNED` if the hand is unavailable (`lat.md/scheduler.md#Supervisor hierarchy`; `src/farmbench/engine/delegation.ts#delegateWorkOrder`; `src/farmbench/engine/scheduler/index.ts:460-483,544-555`). Over-limit orders return `APPROVAL_REQUIRED` when a spend limit is set (`src/farmbench/engine/workforce.ts#setSpendLimit`).
- **Failure modes are typed and visible.** The dispatcher returns `enablingTool: 'hire_worker'` for gated labor calls (`src/farmbench/runner/dispatcher.ts:878-882`), and terminal tasks cannot be re-reviewed.

## Broken / missing for an AI agent

1. **Every useful crop action still needs an operator, and the agent has no hired crew on day 1.** The owner `W-owner` works as an operator and is exempt from certifications (`src/farmbench/engine/scheduler/index.ts:137-150`), so this is a soft constraint — but an agent that hires a crew and then tries to spray with it must satisfy `sprayer_applicator` **and** `wps_handler` (`src/farmbench/tools/registry-work-order-activation.ts:195-231`; `scheduler/index.ts:156-160`) and have per-liter product inventory (`src/farmbench/tools/registry-work-orders.ts:979-993`). That qualification chain is not summarized in the prompt or observation.
2. **Lifecycle tasks and work orders are two different systems.** `assign_task` grades an instruction and tracks attendance (`task-assignments.ts`), while `delegate_work_order` attaches a preferred hand to a scheduler work order (`delegation.ts`). An agent can reasonably conflate them and expect a chore ticket to plant a field; it will not.
3. **Capacity is tight at default settings.** Crew 2 / machines 1 / trucks 1 with an overhead reserve that holds back one crew slot (`src/farmbench/engine/scheduler/capacity.ts:32-37,152-165`) means only one order usually binds at a time; additional orders sit `queued` and can be silently reassigned or auto-cancelled after 21 days (`src/farmbench/engine/scheduler/carry-over.ts:20,27`; `scheduler/index.ts:855-860,873-904`).
4. **`coach_worker` needs a completed task** (`src/farmbench/engine/worker-performance.ts:112-114`) and `set_autonomy_policy` needs a foreman (`:166-172`): both are ungated at registration but reject early calls. The tool descriptions do not consistently state those preconditions. All four labor-performance tools (`coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`) previously exposed only `{"action": ...}` in their provider schemas; map entries were added in this pass so native tool-callers can supply `worker_id` and the other documented arguments (see `01-world-clock-and-tools.md`).

## How to fix

- Add a single read-only `get_crew_readiness` view that reports, per worker, employment, skill, certifications, fatigue, spend limit, and which field operations they are qualified for, and include it in `buildObservation`.
- Have `plant_field`/`harvest_field`/`spray_field` return the activation result (including `queued` and the reason) in a prominent `data` field, not only a top-level code, so the agent can tell that a crew action is still pending.
- Make the prompt cheat sheet include `machine_id` and `operator`, and add a note that hiring crew does not remove the need to name an operator for work orders.
- Add precondition fields to the `inputSchema` descriptions of `coach_worker`, `set_autonomy_policy`, and `delegate_work_order`, and return structured `enablingTool`/`reason` data on rejection.
