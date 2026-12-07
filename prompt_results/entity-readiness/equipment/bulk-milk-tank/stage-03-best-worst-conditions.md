# Stage 03 - Best and worst conditions

**Stage question:** Is the +3 C/tick warming model driven by real tick and ambient state; do `weatherWearMultiplier` mud x2.5, frozen x1.6 and forced x1.5 apply; does `buildObservation` show temperature and headroom before a pickup decision?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Target 3 C, safe max 4 C, full dump 9 C, rise 3 C/tick, ambient 20 C | `src/farmbench/engine/dairy-operations.ts` lines 183-197 | source-verified | Confirmed |
| Ambient conduction per tick, capped at 4 C | `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (lines 205-246) | source-verified | Confirmed |
| Live ambient comes from the run weather | `src/farmbench/engine/livestock-tick.ts` line 1529 (`ambientC: runWx.tMaxC`) | source-verified | Confirmed |
| Mud x2.5, frozen x1.6, forced x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (lines 193-216) | source-verified | Confirmed |
| Weather context resolved from persisted soil | `src/farmbench/engine/machinery-system.ts#workWeatherContext` (lines 155-200) | source-verified | Confirmed |
| Observation shows tank temperature | `src/farmbench/engine/observe.ts#buildObservation` (lines 303-312, 553-562) | source-verified | Confirmed |
| Observation does not show fill/headroom | same symbols | source-verified | Gap |

## Trace

Night weather -> `weatherForRunDay(...).tMaxC` -> `dairyTankTick({ambientC})` -> `nextTankTempC` passive gain `min(4, (ambient - temp) * 0.12)` -> stored `herd.tankTempC` -> `tankDumpShare`. Field work -> `workWeatherContext` (waterFraction, temperature, trafficOverride) -> `applyMachineWear(... weatherMultiplier)` and `terrainFuelUplift`.

## Source-verified specifics and gaps

- The warming model is real and weather-driven: a faulted cooler adds a flat +3 C/tick and removes no heat; a healthy cooler removes up to its serviced capacity; passive ambient gain is capped at 4 C.
- Mud/frozen/forced multipliers are exact and applied to wear (source-verified).
- `buildObservation` discloses temperature but not tank fill or pickup headroom (BT-02). `manage_dairy action=get_dairy_status` does publish capacity, so the information exists through a secondary tool rather than the primary observation.
