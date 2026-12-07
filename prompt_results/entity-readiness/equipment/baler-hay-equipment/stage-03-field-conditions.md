# Stage 3 — Best and worst field conditions

**Question:** Do trafficability, mud/frost/forced wear multipliers and the windrow moisture/forecast reach the agent before committing a 1.5 m pass?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — trafficability is a progress gate, not a booking gate | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Mud ×2.5, frozen ×1.6, forced ×1.5 wear; mud/frozen fuel uplift | `src/farmbench/engine/machinery.ts:193` `weatherWearMultiplier`, `:219` `terrainFuelUplift` | source-verified | Pass |
| Cold-season wear factor is 4, warm 0.5 | `src/farmbench/engine/machinery-system.ts:448`; `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:181` | source-verified | **Drift from prompt (2 vs 4)** |
| Trafficability pauses/blocks progress unless overridden | `src/farmbench/engine/scheduler/index.ts:613`, `:893`, `:2358`; `trafficOverrideFor` `:597` | source-verified | Pass |
| Forced work allowed with override and pays wear/fuel uplift | `weatherWearMultiplier` trafficOverride branch; `terrainFuelUplift` | source-verified | Pass |
| Windrow moisture and 3-day cut window are observable | `manage_forage status` `src/farmbench/tools/registry-work-order-forage.ts:264`; `forageCutWindow` `src/farmbench/engine/forage.ts:1203`; `buildObservation` forage block `src/farmbench/engine/observe.ts:528` | source-verified | Pass |

## Trace

Order active → scheduler tick `trafficable = field.trafficable || trafficOverrideFor(order)` (`scheduler/index.ts:613`) → non-trafficable order paused with `paused_weather` (or progresses under override) → machinery Night pass builds `workWeatherContext` (water fraction, temperature, freezing) → `applyMachineWear`/`machineFuelBurnL` use the multipliers → `weatherWearDeltaPct` and `mudWorkHours` persisted → `buildObservation` exposes windrow `moisturePct`/`rainHits` and the cut window.

## Specifics and gaps

- Best case (dry, firm, dried windrow, no rain forecast) is fully representable: drying in `advanceCuring` (`src/farmbench/engine/forage.ts:568`) lowers moisture and rain adds +9 points and −6 quality.
- Worst case (wet/muddy field, rained-on windrow, high humidity) is representable and consequential (wear ×2.5, fuel uplift, moisture stays above the safe band).
- **Prompt drift:** the prompt states cold-season wearFactor 2; current `COLD_WEAR_MULTIPLIER` is 4 (`machinery.ts:181`).
