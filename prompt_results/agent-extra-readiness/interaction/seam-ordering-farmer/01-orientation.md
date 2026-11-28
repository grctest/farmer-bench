# Stage 1 — Orientation

**Status: WORKS.** `get_observation` is registered and routed, and fields now carry a
source-tick stamp. *Evidence: runtime-probed + source-verified.*

Design intent: `lat.md/tools.md#Observations` promises a compact view of fields, herds,
capabilities, notices and capacity; `lat.md/simulation.md#Tick ordering` is the ordering
contract the agent must reason about. (committed-artifact)

Current trace: the dispatcher exposes `get_observation`; opening seed-1 probe returned
`ok:true` with `fields[0].trafficable=true`, `trafficableSourceTick=0`,
`trafficableAsOf="0:1:morning"`. `buildObservation` stamps those fields at
`src/farmbench/engine/observe.ts:2577-2578` into `FieldObservation`
(`observe.ts:712-719`). *runtime-probed + source-verified.*

Verdict: the agent can see trafficability and *when observation was built*, but the stamp
reflects the observation pass at the end of the tick, not the scheduler's earlier read, so
it cannot reveal the one-slot lag. The previously reported "no source-tick disclosure"
finding is **now fixed** (stamps exist); it simply does not cure the stale consumer.
