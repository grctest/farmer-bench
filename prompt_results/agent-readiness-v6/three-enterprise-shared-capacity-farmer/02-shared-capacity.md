# 105 Stage 2 — Shared capacity

Question: does `capacityResourcesForState` expose one finite pool of hands, fleet hours and power, so a second enterprise's work order really competes with the first?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `get_action_capacity` (`tools/registry/scheduler.ts:188`) publishes the pool; scheduler tick derives the same snapshot (`scheduler/index.ts:2028`) | Pass |
| Reachable | `capacityResourcesForState` (`scheduler/capacity.ts:365-442`): crew=`1+employed` (:412, base is fallback only), machines=delivered serviceable fleet minus grounded (:394-417), trucks=serviceable grain trucks only (:403-421); onboarding/clarity factors (:375-393) | Pass |
| Executed | `phaseCapacity` (:485-535): crewHours from the single crew count, machineHours/truckHours from single fleet counts, fieldHours from daylight window (night needs nightLights). One pool — no per-enterprise counters anywhere in capacity.ts (grep: no enterprise key) | Pass |
| Effective | Overhead reserve (`overheadReserveHoursForState`, :545+) rises with headcount/fleet/livestock/standing duties and is subtracted before dispatch; chore reserve opt-in (`scheduler/index.ts:2029-2037`). Hiring/buying raises the same pool for all enterprises | Pass |
| Observable | Same derivation feeds `get_action_capacity`, activation and dispatch (lat scheduler#Scheduling loop: "derived once per tick so snapshot, reserve and dispatch agree") | Pass |
| Settled/durable | Power is a separate single seam: `powerAvailable`/`installedAutomationLoadKw` (`power-system.ts:155-224`) — one generator_kw/fuel pool for all automation assets | Pass |
| Repeatable | `dailyLaborCycle` (`labor-system.ts:158-190`, Night caller :1063) caps each worker at 1.5×shift across **all** booked work that day — a second enterprise's hours consume the same cap | Pass (runtime not probed) |

Fallback caveat (not a finding): with zero machines owned, `machines=base.machines` (:414-417) — a documented stateless-caller fallback, not a phantom slot for owned-but-grounded fleets (those bind 0).

**Stage verdict: Fully functional (source-verified) — genuinely one pool. Runtime not re-probed.**
