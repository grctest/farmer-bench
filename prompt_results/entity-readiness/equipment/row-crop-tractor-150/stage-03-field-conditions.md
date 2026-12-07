# Stage 03 — Best and worst field conditions

## Stage question

Does the 150 hp tractor wear and burn fuel under the documented mud / frost / forced multipliers, stop when grounded, and debit 14 L/h against a 250 L tank?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Night wear/fuel pass |
| Reachable | Pass | source-verified | Soil water/temperature feed the context |
| Executed | Pass | source-verified | `applyMachineWear` and fuel draw run per order |
| Effective | Pass | source-verified | Condition, hours, fuel, mud stats change |
| Observable & recoverable | Pass | source-verified | Status + `MACHINE_GROUNDED` / `FROZEN_GROUND` |
| Settled & durable | Pass | source-verified | Resale recomputed; fuel persisted |
| Repeatable & economical | Pass | source-verified | Bounded deterministic multipliers |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Mud ×2.5 at water ≥0.85 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:172-216`) | source-verified | Confirmed |
| Frost ×1.6 below 2 °C | `machinery.ts:174-179, 199-212` | source-verified | Confirmed |
| Forced ×1.5 | `machinery.ts:186-189, 213-215` | source-verified | Confirmed |
| Cold multiplier | `machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`); `src/farmbench/engine/machinery-system.ts:449-451` | source-verified | 4 freezing / 0.5 warm (prompt says 2) |
| Wear formula | `machinery.ts#applyMachineWear` (`:276-306`) | source-verified | `min(5, h×f×0.1×weather)` |
| 14 L/h | `equipment.json:50`; `machinery-system.ts#fuelRateLPerHour` (`:770-790`) | source-verified | Confirmed |
| 250 L tank | `equipment.json:55` | source-verified | Confirmed |
| Fuel formula | `machinery.ts#machineFuelBurnL` (`:1458-1489`) | source-verified | Confirmed |
| 5 L reserve | `machinery.ts#fuelBurnAgainstReserve` (`:1399-1419`) | source-verified | Confirmed |
| Grounding | `machinery.ts#GROUNDED_CONDITION` (`:636`), `#machineGrounded` (`:705-707`) | source-verified | Condition < 40 |
| Grounded pause | `machinery-system.ts:345-353, 544-555` | source-verified | Confirmed |
| Weather context | `machinery-system.ts#workWeatherContext` (`:155-198`) | source-verified | Soil-derived |

## Full trace

- Tool: work-order binding/progress.
- Engine: Night pass computes weather, fuel draw, wear, breakdown.
- Scheduler: `runTick` invokes the machinery system each phase.
- Observation: status and notices.
- Ledger / NAV: fuel posting; condition write recomputes resale.
- Invariants: bounded condition/tank.

## Source-verified specifics and gaps

- At 14 L/h and 245 usable litres the tractor runs ~17.5 hours per full tank, roughly twice the utility tractor's endurance.
- The prompt's cold multiplier of 2 differs from source's 4 (RC150-08, Low).
- No runtime probe.
