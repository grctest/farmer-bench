# Stage 2 — Baseline capacity

**Verdict:** WORKS (with an override caveat and two disclosure gaps)
**Evidence:** source-verified; runtime-probed: none.

Question: does `capacityResourcesForState` derive resources from live state rather
than a constant?

## What works

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
(`capacity.ts:343-408`) derives every binding field from state:

- **Crew** = `1 + employed hands` from `state.labour.workers`
  (`capacity.ts:348-351, 389`), with a state-derived onboarding/clarity hours
  factor (`capacity.ts:352-371, 390`) — never from a constant.
- **Machines** = the serviceable fleet: `condition > 0`, not `outOfService`, not
  laid up for the year, delivered, yard-only `construct` implements excluded when
  a catalog is supplied, minus grounded units (`capacity.ts:372-380, 391-394`);
  `base.machines` is used only when the fleet is empty.
- **Trucks** = serviceable `grain_truck*` units only (`capacity.ts:381-383, 398`);
  no bushel-to-slot conversion.
- **Night lights, fatigue, slip risk, sleep debt** from installed security controls
  and the wellbeing seam (`capacity.ts:331-336, 384, 400-406`).

**Live-caller chain (all recompute on each call/tick):**

- `src/farmbench/runner/dispatcher.ts:1539-1542` — every tool invocation builds
  `toolContext.capacityResources` from live state.
- `src/farmbench/runner/dispatcher.ts:427-430` — boot-time `phaseCapacity` call
  (validation only; result discarded).
- `src/farmbench/engine/scheduler/index.ts:2292-2296` (`createSchedulerSystem`)
  and `:676-680` (`runScheduler`) — per-tick derivation.
- `src/farmbench/tools/registry/scheduler.ts:201-205` (`get_action_capacity`),
  `src/farmbench/engine/observe-views.ts:5325`, `src/farmbench/engine/herd-work.ts:212-216`,
  `src/farmbench/tools/registry-work-orders.ts:2721-2723`,
  `src/farmbench/tools/registry-work-order-zones.ts:279-281`,
  `src/farmbench/tools/registry-work-order-activation.ts:155`.

`lat.md/scheduler.md#Capacity`, `#Crew capacity caveat` and `#Economy, information
and capacity` all state this single-source contract, and the code matches it.

## What is broken or missing

- **`...base` passthrough (finding L1).** `capacity.ts:386` spreads `base` first;
  every field except `overheadReserveHours` is overwritten, so a caller that pins
  `base.overheadReserveHours` at `createSession`
  (`dispatcher.ts:411, 468`) keeps it through `resolveOverheadReserveHours`
  (`capacity.ts:824-825`). The live default path passes
  `DEFAULT_CAPACITY_RESOURCES` (no such field), so the persona is unaffected, but
  the rebind guarantee is not absolute for all callers. This is documented as an
  intentional explicit override in `CapacityResources` (`capacity.ts:70-76`).
- **Unavailable hands still count as slots (finding M3).** `crew = 1 + employed`
  counts every employed hand; injury/illness/exhaustion is only enforced later at
  assignment by `operatorQualifiedForOperation`
  (`scheduler/index.ts:1283-1290, 1300-1308`). `get_action_capacity` can therefore
  advertise a slot no hand can staff.
- **Empty-fleet machine floor (finding L2).** When
  `state.machinery.machines.length === 0`, machines falls back to `base.machines = 1`
  (`capacity.ts:391-394`), so the readout reports one machine slot on a farm with
  no machines even though dispatch can bind none (`capableMachineIds` reads the
  state fleet at `scheduler/index.ts:1272-1274`). `lat.md/scheduler.md:174` calls
  this a "machine floor", so it is disclosed, but it can read as a phantom slot.

## Fix

- On live paths pass no `base` (or strip `overheadReserveHours` from it) so all
  capacity inputs are state-derived (`src/farmbench/runner/dispatcher.ts:411, 468`,
  `src/farmbench/engine/scheduler/index.ts:2292-2296`).
- Publish `unavailableCrew` with reasons alongside `schedulableCrew`
  (`src/farmbench/tools/registry/scheduler.ts:297`), or exclude unavailable hands
  from the slot count in `capacityResourcesForState`.
- Report `machines: 0` for an actually empty fleet and surface the legacy floor as
  a separately labelled field rather than a machine slot (`capacity.ts:391-394`).
