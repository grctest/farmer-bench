# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 0 · Low 4.

- [FB-04-01 - Capacity derivation is catalog-aware in some callers and blind in others (Low)](#fb-04-01)
- [FB-04-02 - Truck-fleet slots are not enforced at activation (Low)](#fb-04-02)
- [FB-04-03 - Phase window hours disagree with the uniform tick cadence (Low)](#fb-04-03)
- [FB-04-04 - Seed settled at binding is not reversed when a bound order is cancelled before work (Low)](#fb-04-04)

## FB-04-01

**Capacity derivation is catalog-aware in some callers and blind in others.** Low.

- Where: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:362-427`), `#isYardOnlyMachine` (`:316-333`); callers `src/farmbench/runner/dispatcher.ts:408,1460`, `src/farmbench/tools/registry-work-order-activation.ts:152-155`, `src/farmbench/tools/registry-work-order-zones.ts:274-277`, `src/farmbench/tools/registry-work-orders.ts:2550-2553`, `src/farmbench/engine/observe-views.ts:1663,4667`; catalog-aware callers `src/farmbench/engine/scheduler/index.ts:700-704,2219-2223`, `src/farmbench/tools/registry/scheduler.ts:199-204`.
- Live-caller chain: `activate_work_order` tool -> `activateOperationWorkOrder` -> `capacityResourcesForState(state, capacityResources)` -> crew/machine slot gate; versus `runTick` -> `scheduler` system -> `runScheduler` -> `capacityResourcesForState(state, resources, equipment)`.
- Why it is a defect: with a yard-only construct implement owned, the tool-side machine count is one higher than dispatch's, so a tool can bind an order that the scheduler will later demote, and `get_action_capacity` can disagree with the activation response.
- Fix: pass `catalog.equipment` at every state-derived call; make `catalog` required for production callers.
- Evidence status: source-verified; not re-probed.

## FB-04-02

**Truck-fleet slots are not enforced at activation.** Low.

- Where: `src/farmbench/tools/registry-work-order-activation.ts:950-1093` (no `boundTruckSlots`); `src/farmbench/engine/scheduler/machine-capability.ts:134-155`; `src/farmbench/engine/scheduler/capacity.ts:276-304`; enforcement `src/farmbench/engine/scheduler/index.ts:804-826,1636-1715`.
- Live-caller chain: `start_work_order`/`activate_work_order` -> `activateOperationWorkOrder` -> `machineCapabilityVerdict` (same-truck double booking only) -> active order; next tick -> scheduler dispatch -> truck-slot check -> `queueWorkOrder`.
- Why it is a defect: the tool reports a bound haul/transport order while dispatch has the authoritative fleet limit; the order is demoted a tick later, so the agent's plan and the reported status disagree.
- Fix: check `boundTruckSlots(otherOrders, state) >= resources.trucks` in activation and queue with a `truck_slots` reason.
- Evidence status: source-verified; not re-probed.

## FB-04-03

**Phase window hours disagree with the uniform tick cadence.** Low.

- Where: `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` (`:476-523`); `src/farmbench/engine/clock.ts#PHASE_WINDOWS` (`:20-49`), `#advancePhase` (`:100-131`).
- Live-caller chain: `runTick` -> `scheduler` system -> `phaseCapacity(completedClock, resources)` -> `fieldHours` -> `runScheduler` -> operator availability and per-order hours.
- Why it is a defect: each phase is exactly one quarter day of ticks (6 simulated hours) but windows declare 6/5/4/9, so per-phase capacity is not proportional to simulated time and no caller enforces the window at a transition. Per-day totals still sum to 24.
- Fix: one authority - derive hours from `24 / PHASES_PER_DAY` or add an hour coordinate to the clock.
- Evidence status: source-verified; not re-probed.

## FB-04-04

**Seed settled at binding is not reversed when a bound order is cancelled before work.** Low.

- Where: `src/farmbench/tools/registry-work-order-planting.ts:1600-1690` (settle at binding); `src/farmbench/tools/registry/scheduler.ts:486-532` (cancel); `src/farmbench/engine/scheduler/index.ts:2285-2350` (stale-pause auto-cancel), `:2042+` (`reverseWorkOrderCosts`, fuel/wear only).
- Live-caller chain: `plant_field` -> bound activation -> seed lot consumed + ledger posted -> `cancel_work_order` or stale-pause auto-cancel -> order terminal, no seed reversal.
- Why it is a defect: the lens' early-spend rule is met (the slot existed), but the seed is stranded with no crop and no refund path, which is economically wrong for the farmer persona and not disclosed in the cancel response.
- Fix: reverse the seed lot and ledger entry on cancel when no field effect has landed, or document sunk seed explicitly and report it in the cancel envelope.
- Evidence status: source-verified; not re-probed.
