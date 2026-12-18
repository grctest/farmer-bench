# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show the TTL and bump bounds in settled work-order
state, or are they advisory?

## What works (source-verified)

The bounds are **enforced in state**, not advisory records:

- The Night pass mutates `workOrders` in place-by-replacement
  (`scheduler/index.ts#createSchedulerSystem`, `:2341-2456`): TTL cancel (`:2360`), stale
  machine release (`:2374`), due-year anchor (`:2389`), overdue cancel (`:2408`), and the
  bounded priority/`overdueBumps` bump (`:2420-2424`) are all written to
  `carried`/`working.workOrders` and committed to `working` at `:2456`.
- Notices are persisted with stable ids for each transition (`STALE_PAUSED_ORDER` `:2361-2368`,
  `OVERDUE_ORDER` `:2409-2436`, `REPAIR_COMPLETED` in `machinery-system.ts:1103-1114`).
- The bound constants are persisted on the order/observation: `overdueBumps`
  (`work-orders.ts#WorkOrderState`, `:514-520`), `pausedDay`/`pausedYearIndex` (`:511-513`),
  and derived `bumpCap`/`autoCancelDays` (`observe.ts#CarryoverObservation`, `:3631-3635`).
- `resumeTelemetry` accumulates idle-while-paused hours, resume count and planned resumes
  into `extendedSystems` (`scheduler/index.ts#2504-2522`; `carry-over.ts#createResumeTelemetry`,
  `#recordResume`, `#recordIdlePausedHours`, `:826-853`).
- Settlement consequences are real where a cancel has a cost: `applyResumeCancel`
  (`carry-over.ts#750-796`) posts a balanced `losses`/`cash` ledger entry when `sunkCostCents`
  is positive; today the built-in cancel decisions all pass zero (`:662`, `:697`), so no ledger
  entry is produced for TTL/overdue cancels.

## What is thin

- No fixed-seed `--seed 1` dispatcher/script probe was executed in this re-audit (operator
  constraint: no tests, no runtime probe). All conclusions are static file/symbol evidence;
  runtime behavior was not re-probed.
- The 365-day settlement evidence is therefore structural rather than re-measured: the Night
  pass is a live `TickSystem` in `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`), and its
  state writes are validated by `assertStateInvariants` on night close
  (`lat.md/simulation.md#Tick ordering`).

## Fix

- If an operator later authorizes a runtime probe, add a `--seed 1` dispatcher script that
  pauses an order, advances 21 nights, and asserts the order is `cancelled` with a
  `STALE_PAUSED_ORDER` notice and that an overdue order's `priority` rose by exactly the
  persisted `overdueBumps` up to 7. Do not treat this report as that runtime evidence.

## Evidence

Live-caller chain: `engine/tick.ts#runTick` → `scheduler/index.ts#createSchedulerSystem.run`
(`:2287`) → Night carry-over block (`:2341-2456`) → `observe.ts#carryoverObservation`
(`:3749`) → `Observation.carryover` (`:4370`) → `tools/registry/observe.ts#get_observation`.
