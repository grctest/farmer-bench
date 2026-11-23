# Stage 3 — Reserve derivation

## Question

Is `overheadReserveHoursForState` deducted from every phase's usable hours?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity`: "`overheadReserveHoursForState` holds back a minimum reserve from each phase." `lat.md/machinery-labor.md#Inputs and upkeep`: `overheadReserveHours` reserves labor for upkeep with per-worker/asset/head constants. `lat.md/scheduler.md#Capacity` also says truck slots bound against the fleet, and the tool description promises "with the overhead reserve held back." The guarantee is that each phase's usable hours are reduced by the reserve.

## What works

- `overheadReserveHoursForState` (`src/farmbench/engine/scheduler/capacity.ts:139-162`) genuinely derives a positive daily figure from headcount, asset count and livestock head via `overheadReserveHours` (`engine/upkeep.ts:84`), clamped by `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5` (`:132`). At seed 1 opening it returns `1.36` h/day (probes `out-orientation.json`, `out-year.json`).
- `resolveOverheadReserveHours` (`:229-241`) correctly falls back to that figure when no explicit override exists, and the tool uses it (`registry/scheduler.ts:161`).
- `reservePhaseShareHours` (`:179-190`) correctly apportions a daily reserve to a phase window (`1.36 × 6/24 = 0.34h` at morning), and `availableCrewHours` (`:193-205`) subtracts it (`6 → 5.66`). This part of the derivation is correct and observable.
- The booking path also consumes the reserve indirectly: `activateOperationWorkOrder` passes `resolveOverheadReserveHours(...)` into `schedulableCrewSlots` (`registry-work-order-activation.ts:700-704`), so one crew slot is held back at booking (`out-booking-gate.json`).

## What is broken or missing for an AI agent

- **The live tick dispatch never deducts the published reserve.** `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:1126-1139`) reads `explicitReserve = options.resources.overheadReserveHours ?? 0` and subtracts a phase share *only* when that explicit override is positive. `DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:40-44`) has no `overheadReserveHours` field, and `createSession` passes that default through `systems.ts:154-155` (`out-reserve-binding.json`: `session.capacityResources = {crew:2, machines:1, trucks:1}`). So `explicitReserve` is `0` on every normal season and `dispatchHours = capacity.fieldHours`.
- **Probe proof.** On identical seed-1 state with one active order: default resources progress the full `5.497h` (order completes); explicitly setting the *same published* reserve `1.36` shaves `0.34h` (`5.157h`, not complete); setting `24h` blocks dispatch to `0h`. `defaultIgnoresPublishedReserve: true` (`probes/out-reserve-binding.json`). The reserve can change dispatch — but only if a caller manually supplies the value that the engine already knows how to compute.
- **No agent-visible signal when the reserve binds.** The scheduler emits `WORK_ORDER_COMPLETE`, `WORK_ORDER_PAUSED`, `OVERDUE_ORDER`, etc., but no reserve-specific notice code exists (`grep` over `src/` found no scheduler `RESERVE_*` notice code; `RESERVE_ALERT` in `tools/registry/foundation.ts:297` is an unrelated market/auction reserve). A season cannot report that the reserve constrained work.

## Fix

1. In `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1126-1139`, resolve the reserve once per tick with `resolveOverheadReserveHours(state, options.resources)` and subtract `reservePhaseShareHours(reserve, capacity.windowHours)` unconditionally, keeping an explicit override only as a deliberate escape hatch. Import `resolveOverheadReserveHours` alongside the existing capacity imports (`:54-60`).
2. Emit a bounded `OVERHEAD_RESERVE_APPLIED` effect/notice (with the reserve and resulting dispatch hours) when the reserve first binds a phase, so a fixed-seed year yields observable settlement evidence.
3. Add a regression test asserting that the default seed-1 tick dispatches `fieldHours − reservePhaseShareHours(overheadReserveHoursForState(state), windowHours)`, not `fieldHours`.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts:132,139-162,179-205,229-241`, `src/farmbench/engine/scheduler/index.ts:54-60,1126-1146`, `src/farmbench/engine/systems.ts:154-155`, `src/farmbench/runner/dispatcher.ts:360-388`, `src/farmbench/engine/upkeep.ts:84`; `--seed 1` probes `out-reserve-binding.json`, `out-orientation.json`, `out-year.json`.
