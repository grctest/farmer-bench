# Stage 2 — Acquisition (v4)

## Intended behavior

`prompts/03-crops-only-farmer.md` §3.2 and §4 require `order_input` for seed/fertilizer/lime/crop protection, supplier shocks, bulk rules, and `pendingInputs` so the agent does not plant before delivery.

## Current state

**Works.** `src/farmbench/tools/registry/inputs.ts` schedules real purchase orders with due days; same-day orders use `src/farmbench/core/ids.ts#uniqueNoticeId:149` (`:269-270` in `inputs.ts`) so no duplicate-notice crash (F-02). `buildObservation` publishes `pendingInputs`; catalog systems (equipment/supplyShocks/ecosystem) are gated behind `realism_v1` by `src/farmbench/engine/systems.ts#catalogSystemOptions`, so `standard` runs stay comparability-frozen (F-15 fixed). `dry_run` is gated at the dispatcher (`src/farmbench/runner/dispatcher.ts`) and field-work/scheduler/inputs wrap it (F-07 fixed).

**Broken/missing.** F-11 still-open: the price/supplier view from `get_input_market` is unavailable, so an agent cannot compare suppliers before ordering. F-06 (advisory): `scheduleHaulBooking` (`src/farmbench/tools/registry/logistics.ts:299`) is still internal; haul capability is reachable via `haul_load`/`schedule_delivery`/`sell_spot scheduleHaul`.

## Fix

Catalog-backed input market view; register `schedule_haul_booking` or correct the documented tool names.

## Verdict

Acquisition settles correctly; the pre-purchase price view is the open gap.
