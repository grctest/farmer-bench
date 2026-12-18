# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional.** Weather, mud, frost, forced work, grounding and 7 L/h fuel draw are all wired into the machinery tick with persisted consequences. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening; horizon 365 days / 1,460 ticks. Worst-case arithmetic uses the published multipliers, not a probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Work-order verbs registered; machinery status is phase `'*'`. |
| Reachable | PASS | Trafficability and weather come from persisted field/weather state; `trafficOverride` is an explicit order option. |
| Executed | PASS | `applyMachineWear` runs inside the machinery system for every progressed order and its working implement. |
| Effective | PASS | Condition, engine hours, tank litres, mud hours and weather-wear delta all persist; wear posts a repairs ledger debit. |
| Observable and recoverable | PASS | `FROZEN_GROUND`/`MACHINE_GROUNDED` notices, status `mudWorkHours`/`weatherWearDeltaPct`, resume tools. |
| Settled and durable | PASS | Condition writes route through `withRecomputedResale`; the tank is floored at the 5 L reserve. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | Implicit on any progressing work order (`start_work_order`, `activate_work_order`, field-work verbs) plus `refuel`; `trafficOverride` is a boolean order argument. |
| Registration and availability predicate | Work-order entries in `schedulerToolEntries`/`fieldWorkToolEntries`; no extra predicate; phase `M/A/E`. |
| Handler | `src/farmbench/engine/machinery-system.ts#createMachinerySystem.run` (wear pass), `src/farmbench/engine/scheduler/index.ts#runScheduler` (trafficability pause). |
| Engine mutation | `src/farmbench/engine/machinery.ts#applyMachineWear` writes condition, engine hours, resale, `mudWorkHours`, `weatherWearDeltaPct`; `#machineFuelBurnL` and `#fuelBurnAgainstReserve` debit the tank; `#weatherWearMultiplier` and `#terrainFuelUplift` shape both. |
| Scheduler/Night caller | The `machinery` TickSystem in the canonical order (slot 9, before labour/markets/finance); the scheduler pauses non-trafficable fields unless `trafficOverride`. |
| Persisted state and invariants | `machine.condition`, `engineHours`, `fuelTankL`, `mudWorkHours`, `weatherWearDeltaPct`, `resaleValueCents`; condition bounded 0..100 by `assertConditions`. |
| Observation | `FROZEN_GROUND` notice (`NOTICE-FROZEN-GROUND-...`), `MACHINE_GROUNDED` notice, `FUEL_RESERVE_LOW`, exhausted-order pause reason `machine refuel — tank dry`, status fields. |
| Ledger/NAV settlement | Per progressed hour the scheduler posts `repairs` debit for `wearHoursValue × 100` cents (cash credit for non-regime, or alongside the inventory credit for regime machines). NAV machinery bucket reads the recomputed resale. |
| Exact source symbols | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineFuelBurnL`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor`, `#COLD_WEAR_MULTIPLIER`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`. |
| Evidence class | Source-verified. |

## Entity-specific checks and arithmetic

- **Wear formula.** `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + loaderOverloadUplift))`. The loader term is 0 for the tractor.
- **Wear factor.** `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct)`; `COLD_WEAR_MULTIPLIER` is 4. A warm 8 h pass at 0.5 gives 0.4 condition points; a freezing 8 h pass gives 3.2 points (8×), before weather.
- **Best case.** Dry, trafficable, warm: multiplier 1, factor 0.5 → 0.4 points per 8 h. Fuel 7 L/h × 8 h = 56 L at the quoted diesel price, inside the 65 L usable tank.
- **Worst cases.** Mud (`waterFraction ≥ 0.85`): ×2.5 → 1.0 point per 8 h. Frozen (`temperature < 2 °C` or explicit freezing): ×1.6. Forced work on untrafficable ground (`trafficOverride`): ×1.5 on top of whichever base applied (mud wins over frozen because the ternary checks muddy first). A forced, muddy, cold pass is capped at 5 points per tick.
- **Grounding.** `machineGrounded` is `condition < 40`; `machineWorkRateFactor` returns 0 below 40, and the machinery system pauses an active order when its unit crosses the threshold mid-order, returning the machine unworn for that tick.
- **Fuel.** The catalog rate is 7 L/h and the tank 70 L; the 5 L reserve is unreachable, so 65 L usable. A dry draw applies the litres it could and pauses the order with the refuel path.
- **Frozen-field pause.** A field whose soil trafficability reason is `frozen` pauses the order unless the order carries `trafficOverride`; a frozen field that is worked under override takes the forced multiplier.

## Findings

- No stage-specific finding. (The odometer scale is stage 6; the fuel-expense double leg is stage 5; cold-exposure night arithmetic is stage 8.)
