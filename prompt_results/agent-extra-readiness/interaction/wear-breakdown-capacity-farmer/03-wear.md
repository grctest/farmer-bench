# Stage 3 — Wear

**Question.** After real work through `end_phase`, does `applyMachineWear` decay
condition and does capacity respond before grounding?

**Docs consulted.** `lat.md/machinery-labor.md#Machinery wear`
("applyMachineWear updates condition"; "MACHINE_SERVICE_INTERVAL_HOURS sets service
cadence"; "machineWorkRateFactor returns 0 below GROUNDED_CONDITION"),
`lat.md/simulation.md#Tick ordering` (`runTick` runs systems in canonical order;
`facade.ts#endPhase` drives it), `lat.md/scheduler.md#Capacity`,
`lat.md/scheduler.md#Scheduling loop`.

## What works (source-verified)

- `src/farmbench/engine/machinery.ts#applyMachineWear` (lines 265–295) computes
  `wearPoints = min(5, hours * wearFactor * 0.1 * weatherMultiplier * (1 +
  loaderOverloadWearUplift))`, subtracts it from condition, increments `engineHours`,
  and recomputes resale through `withRecomputedResale` (lines 561–573), so condition
  decay immediately lowers the machine's `resaleValueCents` (the NAV basis).
- **Live callers (not a published-only helper):**
  - `src/farmbench/engine/machinery-system.ts#createMachinerySystem#run` calls it on
    the breakdown branch (line 497) and on the normal wear branch (line 518) for
    every machine with a worked order in the tick. Caller chain:
    `engine/systems.ts#createStandardSystems` (registers system `machinery`) →
    `engine/tick.ts#runTick` → `facade.ts#endPhase` →
    `machinery-system.ts#createMachinerySystem#run`. This is the real 365-day season
    path, so decay happens off ordinary work.
  - `src/farmbench/tools/registry/livestock.ts` (line 1837) applies wear to the
    parlor on milking; `src/farmbench/tools/registry/inputs.ts` (line 998) applies
    wear on a selected implement. Both are additional live consumers.
- Condition has two observable consequences before failure:
  1. **Pace (graded).** `machinery.ts#machineWorkRateFactor` (lines 375–382) returns
     1.0 at ≥70, 0.8–0.9 at 40–69, and 0 below `GROUNDED_CONDITION` (40). It is live
     in `scheduler/index.ts#runScheduler` (line 1111), `crop-operations.ts` (line
     437), `dairy-operations.ts` (line 611) and `livestock-tick-helpers.ts` (line
     562), so a worn-but-serviceable machine completes less work per tick.
  2. **Slots (binary).** `capacity.ts#capacityResourcesForState` keeps the machine
     in `serviceable` while `condition > 0` and not out-of-service/laid-up/undelivered,
     then subtracts `groundedMachineCountForState` (condition < 40). Therefore the
     slot count does **not** decline gradually with condition — it drops when the
     machine crosses 40, or when a breakdown stamps `outOfService`. This matches the
     doc's "machines from the delivered, serviceable fleet" rather than a continuous
     condition→slot mapping.
- `observe-views.ts#projectAssetWatch` marks a machine `degraded` when
  `machineWorkRateFactor(condition) < 1` and `blocked` when grounded/out-of-service,
  so observation does disclose the pre-grounding slowdown.

## What is broken or missing for the agent

- **F6 (Low) — no graded signal in the capacity readout.** An agent watching only
  `get_action_capacity` sees `machines` flat from condition 100 down to 41; the pace
  penalty is computed in dispatch but not published on the capacity surface. The
  data exists in `machineWorkRateFactor` and `projectAssetWatch`, so this is a
  disclosure gap, not a physics gap.
- Wear's only direct finance effect is the NAV/resale write; it posts no cash entry
  by itself (by design — cost is recognized at service/repair). Combined with F1,
  a machine can decay toward a free breakdown with no cash consequence until the
  agent intervenes.

## How to fix

- Publish the pre-grounding pace in `get_action_capacity` (e.g.
  `machineWorkRateFloor` from `machineWorkRateFactor`) and/or add a `degraded`
  machine list sourced from `observe-views.ts#projectAssetWatch`.
- No change to `applyMachineWear` itself is needed; its live caller chain is intact.

**Verdict for this stage:** WORKING with a disclosure gap. Wear is live and feeds
both NAV and dispatch pace; the slot drops at grounding, not before → F6.
