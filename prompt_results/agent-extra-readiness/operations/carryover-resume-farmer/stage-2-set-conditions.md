# Stage 2 - Set conditions

Does `setResumeConditions` record conditions the agent can later inspect?

## What works

- `set_resume_conditions` (`src/farmbench/tools/registry/scheduler.ts:1224-1285`) attaches or clears gates on the order; `setResumeConditions` stores the parsed object on `order.resumeConditions` (`src/farmbench/engine/scheduler/carry-over.ts:206-212`), which is part of the persisted work-order state.
- `parseResumeConditions` (`carry-over.ts:159-204`) accepts only the closed key set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`), rejects unknown keys, requires finite numbers/boolean, and enforces agronomic ranges. The tool catches the error and returns `VALIDATION_ERROR` rather than a harness fault (`registry/scheduler.ts:1264-1271`).
- The stored conditions are inspectable in the tool response (`resumeConditions`), in the observation slice, in `get_work_orders`, and in the Night resume plan.

## What is broken or missing

- **`FB-07-04` (Low): the tool accepts terminal orders.** It only checks that the order exists (`registry/scheduler.ts:1240-1260`), despite the description saying "to a paused work order". A `complete`/`cancelled`/`failed` order can be given resume gates (and later cleared), mutating a settled record; no resume decision will ever read them.
- `setResumeConditions` replaces any previous gates wholesale (`:211`), with no merge; that is documented behaviour but easy to lose conditions.

## How to fix

- Refuse non-paused orders with a domain code (`WORK_ORDER_NOT_PAUSED`) and an enabling tool (`get_work_orders`); keep `action: clear` allowed on any order if cleanup is desired.
- Or document that gates on terminal orders are inert.

## Evidence

- `src/farmbench/tools/registry/scheduler.ts:1224-1285`; `src/farmbench/engine/scheduler/carry-over.ts:159-219`.

- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
