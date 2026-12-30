# 3. Operation vocabulary

**Question:** is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## What the docs promise

- `lat.md/scheduler.md#Work orders` — "`WORK_ORDER_OPERATIONS` enumerates supported operations".
- `lat.md/tool-domains.md#Work-order tools` — `createOperationWorkOrder` and its per-operation siblings are the accepted creation path.
- Inside the source, the comment above `store_grain`/`draw_grain` (`work-orders.ts:99-103`) states they are "reserved for a future queue-backed path; today the synchronous storage tools reject capacity failures ... instead of minting a work order they cannot settle".

## What the code does

- `WORK_ORDER_OPERATIONS` (`src/farmbench/engine/scheduler/work-orders.ts:71-104`) has 26 entries:
  `till, plant, fertilize, spray, weed, terminate_cover, irrigate_run, harvest, unload_grain, roll, mulch, stone_pick, bale_straw, haul, transport_machine, construct, custom_hire, winterise_irrigation, verify_field, mow_forage, rake_forage, bale_forage, milking, herd_work, store_grain, draw_grain`.
- `start_work_order` (`registry/scheduler.ts:347` → `createOperationWorkOrder`) validates membership with `WORK_ORDER_OPERATIONS.includes(operation)` (`registry-work-orders.ts:936`). `assertWorkOrders` repeats the check at the invariant boundary (`state/invariants.ts:1018`).
- Catalogue attestation: 20 of the 26 are backed by a machine capability in `src/farmbench/catalog/data/equipment.json` (`till`→`chisel_plow_12ft/field_cultivator_15ft/subsoiler`, `plant`→planters, `harvest`→combines, ...). `custom_hire` is special-cased (`machine-capability.ts:386`); `verify_field` is an internal standalone order created with a sentinel machine; `herd_work` is created only with a session `effectData` (`herd-work.ts:342`); `milking` has **no** producer in `src/`; `store_grain`/`draw_grain` have no capability and no producer.

## Runtime evidence (`probes/probe-vocabulary.seed1.ts`, plus an ad-hoc operation sweep)

- `start_work_order` with `operation: "plow"` → `VALIDATION_ERROR` (clean, `harness: false`, state unchanged).
- Sweep of `start_work_order` across the 26 operations on F-001: all reached `OK` except `construct` (`VALIDATION_ERROR` — needs `structureId`/`assetId`) and `bale_straw` (`NO_RESIDUE`). `store_grain`, `draw_grain`, `milking`, `herd_work`, `custom_hire`, `unload_grain`, ... all minted `proposed` orders.
- `reservedOperations` in the probe output: `store_grain`, `draw_grain`, `milking` and `herd_work` all pass `start_work_order` as `proposed`, then fail to activate (`MACHINE_OUT_OF_SERVICE` on this run because the tractor had already broken; a fresh-run activation of `store_grain` returns `NO_CAPABLE_EQUIPMENT`; `herd_work` returns `NOT_FOUND` because it has no session). They remain `proposed` until cancelled.
- Good news: an out-of-vocabulary operation never crashes and never persists (invariant gate).

## Verdict

**`WORK_ORDER_OPERATIONS` is the exact set accepted by tools, but it is a superset of the operations a created order can actually execute.** A user-facing agent can mint dead-end `proposed` orders for `store_grain`, `draw_grain` (and session-only `herd_work` / producer-less `milking`) that can only be cancelled. The vocabulary is honest about membership but not about executability.

## Fixes

- In `createOperationWorkOrder`, split the list into `WORK_ORDER_OPERATIONS` (the persisted type) and `STARTABLE_WORK_ORDER_OPERATIONS` (executable via `start_work_order`). Reject the reserved entries with `VALIDATION_ERROR` and an `enablingTool` (`store_grain` → `manage_storage`, `milking` → `manage_herd_work`).
- Add a regression test asserting `start_work_order` for every non-startable operation returns `VALIDATION_ERROR` and does not change `state.workOrderCount`.

