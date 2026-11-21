# Stage 2 — Acquisition (inputs, machinery, custom work)

## Intended behavior (lat.md)

`lat.md/machinery-labor.md#Inputs and upkeep` covers input pricing/orders and upkeep reserve; `#Machinery wear`, `#Acquisition and auctions`, and `#Contractor capacity` cover buying/leasing machinery and capacity-bounded custom work. `lat.md/tool-catalog.md#Machinery and labor` and `#Markets and logistics` list the machinery, labor, inputs, and market tool groups. `lat.md/tool-domains.md#Dry run` limits dry-run previews to machinery, labor, markets, and finance. `lat.md/scheduler.md#Supervisor hierarchy` states the farm starts with only the owner.

## What works now

- **`order_input` is ungated and functional.** The seed-1 probe (`probe-solo-diy-farmer-v3b.ts`) called `order_input { product: 'seed-corn_early', quantity: 40 }` and got `OK` with `PO-000002`, `dueDay: 2`, an inventory lot id, and seed-lot germination data — a real purchase order and delivery schedule, not a notice.
- Machinery tools (`buy_machine`, `lease_machine`, `repair_machine`, `refuel`, `schedule_maintenance`, `calibrate_equipment`) are ungated and mutate ownership/ledger state (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`). The starting fleet has 10 serviceable machines (`get_action_capacity` probe: `machines: 10`), so a solo farm need not buy any. FIXED since v1: resale/repair use a stable `fullConditionValueCents` basis (`lat.md/machinery-labor.md#Machinery wear`).
- `sell_spot` and `sell_product` are ungated; `sell_product` is livestock-only and redirects crop products to `sell_spot`/`settle_elevator` (`lat.md/tool-catalog.md#Markets and logistics`). `get_observation` now publishes 4 labelled opportunities with `tool`/`requires`, one of which is `plant_field`.
- **FIXED since v2 — external-labor boundary is enforceable.** `runConfig.allowExternalLabor` (`src/farmbench/engine/labour-management.ts:118-126`) gates `hire_worker` (`src/farmbench/tools/registry/labor.ts:77`), `hire_contractor` (`src/farmbench/tools/registry.ts:483`), and the employed/delegation tools (`src/farmbench/tools/registry/delegation.ts:251`), and is published in the observation (`observe.ts:1152`). Probe with `allowExternalLabor: false`: `hire_worker`, `hire_contractor`, `assign_task`, and `delegate_work_order` were all absent from `availableTools()`. This closes v1 S13 / v2 S12.

## Availability predicate sweep (verified against current source)

Exactly seven `available:` predicates still require an employed worker; all are in `src/farmbench/tools/registry/delegation.ts:34,64,138,165,196,223,252` (the eighth, `assign_task`, is gated in `src/farmbench/tools/registry/labor.ts:680` by the same expression *and* `externalLaborAllowed`). The expression is `state.labour?.workers.some(worker => worker.employed) ?? false`. **No tool needed by a solo operator is gated behind an employed worker**: inputs, machinery, planting, spraying, irrigating, harvesting, livestock chores, sales, phase advance, and reflection are all reachable with `W-owner`. `hire_worker` itself is gated only by `allowExternalLabor`, not by crew size.

## Boundary: `hire_contractor` and `hire_worker`

- `hire_contractor` posts a `contractor_expense` ledger entry and books capacity through `src/farmbench/engine/contractor-capacity.ts#bookContractor` — real work, so the persona must deliberately refuse it. With `allowExternalLabor: false` it is not exposed (probe).
- `hire_worker` is likewise gated by the flag. With the default (`true`) it remains callable and a dispatcher will no longer advertise it as the cure for an injured owner (stage 4).
- **NEW-4:** calling a flag-gated tool returns `PHASE_NOT_ALLOWED` rather than a strategy-specific `EXTERNAL_LABOR_DISABLED`/`NO_CREW` code (probe: `hire_worker => PHASE_NOT_ALLOWED` with `allowExternalLabor: false`). Low-severity ergonomics only.

## What is broken or missing now

1. **No default no-hire scenario wiring.** The flag exists but the canonical opening leaves `allowExternalLabor` true; the persona must set it or self-enforce. This is a configuration/visibility residual, not a wiring bug (covered by S13 FIXED + NEW-4).
2. **Delegation tools report a phase error, not a no-crew error (NEW-4).** The dispatcher has a `NO_CREW` code path for employed-gated tools when `crewHired === 0` (`src/farmbench/runner/dispatcher.ts:1106-1127`), but a call to `hire_worker` with external labor disabled falls through to `PHASE_NOT_ALLOWED`.

## Exact fixes

- Keep the existing `allowExternalLabor` gating. Optionally add `EXTERNAL_LABOR_DISABLED` to `src/farmbench/tools/tool-codes.ts` and have `src/farmbench/runner/dispatcher.ts#invokeToolCore` return it (with `reason: 'external labor disabled by run config'`) whenever `externalLaborAllowed(state) === false` and the tool is `hire_worker`/`hire_contractor`/an employed-gated tool.
- No change to the employed-worker predicates; a solo farm has no one to assign work to.

Cross-reference: [findings-and-fixes.md](findings-and-fixes.md) (S13, NEW-4), [stage-3](stage-3-work-orders-and-labor.md).
