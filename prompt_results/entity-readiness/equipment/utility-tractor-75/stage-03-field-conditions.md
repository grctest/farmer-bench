# Stage 03 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Stage question

Does the tractor wear and burn fuel according to the documented mud / frost / forced-work multipliers, and is it stopped when grounded, with a 7 L/h burn against a 70 L tank?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Night wear pass runs inside `createMachinerySystem` |
| Reachable | Pass | source-verified | Field soil water/temperature feed `workWeatherContext`; no caller label needed |
| Executed | Pass | source-verified | `applyMachineWear` called for every operating order |
| Effective | Pass | source-verified | Condition, engine hours, `mudWorkHours`, `weatherWearDeltaPct` change; fuel tank debits |
| Observable & recoverable | Pass | source-verified | `get_machinery_status` exposes condition, `mudWorkHours`, `weatherWearDeltaPct`, fuel; `MACHINE_GROUNDED` and `FROZEN_GROUND` notices name next tools |
| Settled & durable | Pass | source-verified | Worn condition recomputes resale through `withRecomputedResale`; persisted |
| Repeatable & economical | Pass | source-verified | Multipliers are bounded and deterministic from state |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Mud threshold 0.85, ×2.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:172-216`) | source-verified | Confirmed |
| Frozen ground <2 °C, ×1.6 | `machinery.ts:174-179, 199-212` | source-verified | Confirmed |
| Forced untrafficable ×1.5 | `machinery.ts:186-189, 213-215` | source-verified | `trafficOverride` applies |
| Cold-season wearFactor 2 vs warm 0.5 | `src/farmbench/engine/machinery-system.ts:449-451`; `machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`) | source-verified | `(freezing ? 4 : 0.5)`; note the cold multiplier is 4, not 2, after remediation |
| Wear formula | `machinery.ts#applyMachineWear` (`:276-306`) | source-verified | `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))` |
| Grounding threshold 40 | `machinery.ts#GROUNDED_CONDITION` (`:636`), `#machineGrounded` (`:705-707`) | source-verified | Condition < 40 |
| Grounded order paused | `machinery-system.ts:345-353, 544-555`; notice `:641-652` | source-verified | Mid-order grounding stops the order |
| Fuel rate from catalog | `machinery-system.ts#fuelRateLPerHour` (`:770-790`) | source-verified | 7 L/h for this tractor |
| Fuel burn formula | `machinery.ts#machineFuelBurnL` (`:1458-1489`) | source-verified | hours × rate × (1 + uplifts) |
| Tank draw with 5 L reserve | `machinery.ts#fuelBurnAgainstReserve` (`:1399-1419`) | source-verified | Tank cannot fall below `FUEL_TANK_RESERVE_L` |
| Terrain fuel uplift | `machinery.ts#terrainFuelUplift` (`:219-238`) | source-verified | Mud +15%, frost +5%, forced +10% |
| Weather context from soil | `machinery-system.ts#workWeatherContext` (`:155-198`) | source-verified | `waterFraction = waterMm / fieldCapacityMm`; temperature from soil or weather |

## Full trace

- Public tool: work-order tools bind the tractor; no separate wear tool.
- Schema / registration / availability: scheduler activation (`scheduler/machine-capability.ts`).
- Handler: work-order progress produces `lastProgressHours`.
- Engine mutation: `createMachinerySystem` Night pass computes weather, fuel draw and wear (`machinery-system.ts:358-531`).
- Scheduler / Night: `runTick` invokes the machinery system every phase; wear applies on progressed orders.
- Observation: `get_machinery_status` (`machinery.ts:685-811`) and notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`.
- Ledger / NAV: fuel cost posts through `fuelConsumptionPosting`; condition write recomputes resale/NAV.
- Invariants: condition bounded 0..100, tank non-negative; `withRecomputedResale` clamps.

## Source-verified specifics and gaps

- The prompt states cold-season `wearFactor` 2; current source uses `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) as the freezing multiplier and 0.5 warm. This is a prompt-vs-source numeric drift (Low; documented in `findings-and-fixes.md` as UT-07) but the mechanic is live.
- Mud and frost are mutually exclusive in the base term (mud wins), then forced-work multiplies; both are bounded.
- No runtime probe was performed; the multipliers are source-verified only.
