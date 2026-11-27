# Stage 6 — System wiring

## Question

Does `createSchedulerSystem` wire these gates into the live scheduling pass?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) calls `createSchedulerSystem` the `TickSystem` entry point that "enforces qualification, truck-slot, and fatigue rules". `lat.md/simulation.md#Tick ordering` (line 17) fixes `CANONICAL_SYSTEM_ORDER` and `createStandardSystems`. `lat.md/architecture.md#Run lifecycle` (line 19) shows `runTick` invoking each system in order.

## What works

- **The scheduler is live in the canonical tick.** Probe `out-06`: `scheduler` appears in `CANONICAL_SYSTEM_ORDER` (between `events` and `agronomy`) and in `standardSystemNames()`. Source: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/systems.ts#createStandardSystems:154`.
- **`createSchedulerSystem` calls the gated dispatch path.** `createSchedulerSystem` (`scheduler/index.ts:981-1275`) computes `phaseCapacity` (line 988), handles night carry-over, then calls `runScheduler` (line 1140). `runScheduler` is the function that calls `operatorQualifiedForOperation` at lines 350, 558, 571, 611, 621, 825, 891, 901 and `selectNextQueuedOrder` at line 517. Live chain: `createStandardSystems:154 → createSchedulerSystem:981 → runScheduler:245 → operatorQualifiedForOperation:181`.
- **The qualification helper has other live callers too:** `delegateWorkOrder` through `tools/registry/delegation.ts:261-268`, and `buildObservation`'s `qualifiedOperations` through `observe.ts:1532-1534`. It is not a dead helper.
- **Settlement is reached.** Probe `out-06`: a till order created and activated through the dispatcher on seed 1 became `complete` after the tick systems ran, and the full season advanced 1460 ticks.

## What is broken or missing for an AI agent

- **The wiring is correct but the wired gate is incomplete.** Being live is not the same as being correct: F1 (`operatorQualifiedForOperation` has no skill floor / specialty / fatigue / authority) and F2 (the active-order loop never rechecks fatigue) are defects *inside* the live path, so "wired" cannot be reported as a pass on gating correctness.
- **Fatigue is wired only into `slipForOperator` (a hours multiplier) and `availableOperatorIds` (auto-dispatch selection)**, not into the active-order recheck. The live caller chain exists but the fatigue decision does not change an active binding.
- **No agent-facing diagnostic names which gate paused an order.** The `WORK_ORDER_PAUSED` effect exists (`scheduler/index.ts:375-379`), but the work-order observation exposes only a generic `pausedReason` string, so an agent cannot tell "no qualified operator" from "field not trafficable" without reading notices.

## Fix

1. Keep the wiring, but fix the gate bodies per F1/F2; add a regression test that driving one tick with a fatigued bound operator pauses the order.
2. Add a structured `gateBlockers` field on `WorkOrderObservation` (qualification / fatigue / daylight / trafficability / capacity) so the live wiring is auditable from the tool surface.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-1275,#runScheduler:245-684` (gate call sites 350/517/558/571/611/621/825/891/901); `src/farmbench/engine/systems.ts:24,154`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `src/farmbench/tools/registry/delegation.ts:261-268`; `src/farmbench/engine/observe.ts:1532-1534`; `--seed 1` probe `probes/out-06-year.json` (`wiring`, `year`).
