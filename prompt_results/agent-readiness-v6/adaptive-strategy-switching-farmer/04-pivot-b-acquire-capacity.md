# 15 Stage 4 — Pivot B: acquire capacity
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Action | Tool (registration verified by grep) | Handler/engine effect | Same-run usability | Symbol | Verdict |
|---|---|---|---|---|---|
| Lease land | `create_lease` leases.ts:344 | lease created; field materializes in `state.fields`/`land.parcels` per leases engine (lat: leases group) | newly materialized fieldId is a normal field for `plant_field`/pond build (field lookups are by id over state.fields, e.g. buildFishPond :1131) | `create_lease` | pass (source/lat); exact parcel-materialization lines Not verifiable in budget |
| Buy land | `buy_land` leases.ts:708 | parcel tenure owned — also the enablingTool named by pond build FIELD_NOT_OWNED | owned parcel satisfies pond `buildFishPond` check (14 stage 2) | `buy_land` | pass |
| Hire crew | `hire_worker` labor.ts:313 | worker appended to `state.labour.workers` | scheduler qualification reads workers live (`workerAvailable`, skill floors scheduler/index.ts:341/370 grep); pond care WORKER_UNAVAILABLE→hire_worker path verified in 14 | `hire_worker`, `workerAvailable` labor.ts | pass |
| Buy machine | `buy_machine` machinery.ts:820 | machine appended; fleet presence flips `machinery` domain (active-domains.ts:19-21) | `activate_work_order` re-derives capacityResources from state (lat tool-plumbing:49) so a just-bought capable machine can bind a queued proposal same-run | `buy_machine`, `activateOperationWorkOrder` | pass (source/lat) |
| Activate queued work | `activate_work_order` scheduler.ts:369 | `activateOperationWorkOrder` re-derives resources, checks machine/implement capability (lat tool-plumbing:49) | proposal → active only with capable free equipment+operator | `schedulerToolEntries` | pass |
| Capacity read | `get_action_capacity` (prompt-named) | capacity readers over current state | reflects hires/purchases immediately (state-derived) | lat | pass (registration-level) |

Cash gates: lease/buy/hire/machine handlers debit via ledger patterns (lat tool-catalog money group); insufficient-cash rejections return input state (pattern verified across handlers read). No caller-forged capacity: scheduler re-derives at activation (lat) and at every tick (scheduler/index.ts:367 comment "not over caller-declared skill, at booking and at every tick" — grep-verified).
