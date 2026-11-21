# Stage 2 — Acquisition (inputs, machinery, custom work)

## Intended behavior (lat.md)

`lat.md/machinery-labor.md#Inputs and upkeep` covers input pricing/orders and upkeep reserve; `#Machinery wear`, `#Acquisition and auctions`, and `#Contractor capacity` cover buying/leasing machinery and capacity-bounded custom work. `lat.md/tool-catalog.md#Machinery and labor` and `#Markets and logistics` list the machinery, labor, inputs, and market tool groups. `lat.md/tool-domains.md#Dry run` says dry-run previews are limited to machinery, labor, markets, and finance. `lat.md/scheduler.md#Supervisor hierarchy` states "the farm starts with only the owner; a foreman tree is built by hiring."

## What works now

- `order_input` is ungated by an availability predicate, validates product/supplier against the catalog, posts the expense, and schedules delivery; its result includes due-day/ETA data. The scripted run successfully ordered and planted seed on seed 1.
- `buy_machine`, `lease_machine`, `repair_machine`, `refuel`, `schedule_maintenance`, `calibrate_equipment` are ungated and perform real ownership/ledger mutations (`src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). The probe showed the starting fleet has 10 serviceable machines, so a solo farm need not buy any.
- FIXED since v1: machinery resale/repair now scale from a stable `fullConditionValueCents` basis, removing the low-condition NAV-mint exploit (`lat.md/machinery-labor.md#Machinery wear`; `agent-readiness/implementation-status.md` second pass).
- `sell_spot` and `sell_product` are ungated. `sell_product` is livestock-only and redirects crop products to `sell_spot`/`settle_elevator` with a validation code rather than an opaque `NOT_FOUND` (`lat.md/tool-catalog.md#Markets and logistics`).

## Availability-predicate sweep (verified against current source)

Exactly eight `available:` predicates require an employed worker; a solo farm cannot call those tools, and needs none of them:

| Tool(s) | File / line |
|---|---|
| `assign_task` | `src/farmbench/tools/registry/labor.ts:623` |
| `assign_report`, `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `delegate_work_order` | `src/farmbench/tools/registry/delegation.ts:33,63,137,164,195,222,250` |

The expression is uniformly `state.labour?.workers.some(worker => worker.employed) ?? false`. **No tool needed by a solo operator is gated behind an employed worker**: planting, spraying, irrigating, harvesting, livestock chores, machinery, inputs, sales, phase advance, and reflection are all reachable with `W-owner`. This is the strongest positive result and matches `lat.md/scheduler.md#Supervisor hierarchy`. Do **not** remove the employed-worker gate from `assign_task` — a solo farm has no one to assign work to.

## Boundary: `hire_contractor` and `hire_worker` (S12)

- `hire_contractor` (`src/farmbench/tools/registry/machinery.ts:680`) is exposed with no availability predicate in morning/afternoon/evening. It is not notice-only: it posts a `contractor_expense` ledger entry and books capacity via `src/farmbench/engine/contractor-capacity.ts#bookContractor`, applying a real field effect for harvest/spray/till.
- `hire_worker` (`src/farmbench/tools/registry/labor.ts:67`) is likewise ungated and callable.
- For the "does everything themselves" persona these are out of scope by definition, but the tool surface exposes no strategy flag to disable them. The agent must self-enforce the boundary, and the dispatcher even offers `hire_worker` as the cure for an injured owner (`src/farmbench/runner/dispatcher.ts:861`). This is a reporting/boundary gap, not a wiring bug.

## What is broken or missing now

1. **External-labor boundary is not enforceable (S12).** There is no `allowExternalLabor` capability token in run config or observation to let the harness disable `hire_worker`/`hire_contractor`/`assign_task`/`delegate_work_order` for this persona.
2. **Delegation tools report a phase error, not a no-crew error (S12-adjacent).** Calling an employed-gated tool with zero workers can yield `PHASE_NOT_ALLOWED` plus `enablingTool: hire_worker` (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, night/availability branch near 830-888), which conflates "unavailable in this state" with "not allowed in this phase."

## Exact fixes

- Add `runConfig.allowExternalLabor` (a config flag, not a scoring rule) and gate `hire_worker`, `hire_contractor`, `assign_task`, and `delegate_work_order` on it; publish the flag in `Observation` so the agent can verify its own strategy constraints. Keep the default permissive for other personas.
- In `src/farmbench/runner/dispatcher.ts#invokeToolCore`, emit `TOOL_NOT_AVAILABLE` with code `NO_CREW` and `enablingTool: 'hire_worker'` for the eight employed-gated tools when `crewHired === 0`, instead of a phase error.
- No change to the predicates themselves.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S12), [stage-3](stage-3-work-orders-and-labor.md).
