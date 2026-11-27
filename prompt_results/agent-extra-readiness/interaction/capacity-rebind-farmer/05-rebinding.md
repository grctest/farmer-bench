# Stage 5 — Rebinding

## Question

When the same fixed-seed phase is re-run after a purchase, do dispatch slots expand to reflect the new resources instead of a snapshot taken at session start?

## Intended contract (docs)

`lat.md/scheduler.md#Crew capacity caveat:65-67` states that `capacityResourcesForState` derives real slots from hands and the serviceable fleet and that "hiring or buying kit raises binding capacity." `lat.md/tools#Dispatcher sessions:15-17` says sessions carry mutable run context across rounds; `lat.md/design-decisions#Immutable state:19-23` says `snapshot()` caches by state identity, so a mutation must invalidate any view. `lat.md/architecture#Run lifecycle:17-19` says each phase commits a snapshot.

## What works

- Machine purchase rebinds in-place and across sessions. Probe `buyMachine`: `fleetBefore: 10`, `fleetAfter: 11`, `sameSession.machines: 11`, `freshSession.machines: 11`, `direct: {crew:1, machines:11, trucks:1}`. This rules out a session-start snapshot for machines.
- Hire rebinds crew: probe `hireWorker` `employed: 1`, `sameSession.crew: 2`, `freshSession.crew: 2` (fresh session built from the post-mutation `session.run`), `direct.crew: 2`, `obsCapacity.crewSlots: 2`. Two hires gave `crew: 3` and 2 simultaneously active orders in the throughput probe.
- The tick path re-reads live state each phase: `src/farmbench/engine/scheduler/index.ts#runScheduler:264` recomputes `effectiveResources`; the full-year probe's baseline arm ended at `machines: 9` (wear/breakdown) from an opening 10, so slots track fleet condition through the season.
- The live-caller chain for tool-visible rebinding is `src/farmbench/runner/dispatcher.ts:1310-1313` (per-call context) → `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:156-160` → `capacityResourcesForState` / `phaseCapacity`, and `src/farmbench/engine/observe.ts:1111` → `buildObservation`.

## What is broken or missing for an AI agent

- **Only the crew's first step is absorbed by the reserve.** At crew 2 the tool reports `schedulableCrew: 1` and the second activation returns `OK:queued` (active 1 / queued 1); at crew 3 it reports `schedulableCrew: 2` and both activate. `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots:213-226` always holds one slot back while the daily reserve is positive. Meanwhile `runScheduler` at `index.ts:326-332` gates on raw `effectiveResources.crew` (2), which would permit two. The agent-visible "rebound" therefore lags one hire behind the engine's own dispatch arithmetic.
- **Trucks never rebind** (stage 6), so a haul-only expansion is invisible to `get_action_capacity` and to `boundTruckSlots` gating at `index.ts:533-538,811-813`.
- The tick system's own `phaseCapacity` value remains pinned to the session-start base (stage 3); rebinding on that path is an accidental side effect of `runScheduler`'s internal recomputation, not an explicit contract.

## Fix

1. Make the reserve rule uniform: in `index.ts:326-332`, compute the slot budget from `schedulableCrewSlots(effectiveResources.crew, resolveOverheadReserveHours(state, resources))`, or publish the raw-crew slot budget in `get_action_capacity` and drop the reserve hold from activation. Either way, make `Observation.capacity`, `get_action_capacity`, and `runScheduler` report the same number.
2. Recompute resources once per tick in `createSchedulerSystem.run` (stage 3 fix) so rebinding is explicit at the dispatch boundary.
3. Add a fixed-seed regression that buys/hires mid-session and asserts `get_action_capacity` slots, `Observation.capacity`, and the number of active work orders all change.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78,#schedulableCrewSlots:213-226`; `src/farmbench/runner/dispatcher.ts:1310-1313`; `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:156-160`; `src/farmbench/engine/scheduler/index.ts#runScheduler:264,326-332,533-538`; `src/farmbench/engine/observe.ts:1111-1119`; `--seed 1` probe fields `buyMachine.sameSession/freshSession`, `hireWorker.sameSession/freshSession`, `hire0/hire1/hire2`, `year.baseline.capacityMid/capacityEnd`.
