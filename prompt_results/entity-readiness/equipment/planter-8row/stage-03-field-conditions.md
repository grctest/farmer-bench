# Stage 03 - Best and worst field conditions

**Stage question:** Do `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse `plant` on an untrafficable field; do mud x2.5, frozen x1.6 and forced x1.5 apply; does the agent see soil temperature, moisture and trafficability before committing so 6.1 m and 5 ac/h become a real window?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Grounded below 40 | `src/farmbench/engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION` (lines 705-707, 636) | source-verified | Confirmed |
| Mud x2.5 / frozen x1.6 / forced x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (lines 193-216) | source-verified | Confirmed |
| Soil context from persisted field | `src/farmbench/engine/machinery-system.ts#workWeatherContext` (lines 155-200) | source-verified | Confirmed |
| Trafficability computed and override disclosed | `src/farmbench/engine/machinery-system.ts` lines 277-375 | source-verified | Confirmed |
| Work window assesses trafficability | `src/farmbench/engine/work-windows.ts` (lines 188-290) | source-verified | Confirmed |
| Capacity (6.1 m, 5 ac/h) used for acres | `src/farmbench/engine/physics.ts`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (line 1147) | source-verified | Confirmed |
| Capacity not in primary observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Gap (Low) |

## Trace

Field soil state -> `workWeatherContext` -> wear/fuel multipliers. Work-window assessment -> trafficability flag -> order paused/refused. Rate: plan `areaRateAcH` from `physics.ts` -> `advanceWorkOrder(hours * areaRateAcH)`.

## Source-verified specifics and gaps

- Bad-ground work is priced (heavier wear/fuel) and can be refused (source-verified).
- The 6.1 m / 5 ac/h numbers are catalog facts that flow into `areaRateAcH`; I did not find them surfaced in the primary observation (Low, CAP-OBS).
