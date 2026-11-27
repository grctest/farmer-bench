# Stage 3 — Best and worst field conditions (`grain_truck_25t`)

Verdict: **Partially functional**. Wear multipliers, grounding and the cold-season wear factor are live and exact; distance fuel is not — the 0.35 L/km catalog rate is never read and the truck burns at a 10 L/h fallback.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `weatherWearMultiplier` = 2.5 mud (water ≥0.85), 1.6 frozen (<2 °C), ×1.5 forced | Confirmed | source-verified | `engine/machinery.ts:75-118` | Effective |
| `applyMachineWear wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | Confirmed | source-verified | `engine/machinery.ts:175-198` | Executed |
| Cold-season `wearFactor` 2 vs warm 0.5 | Confirmed | source-verified | `engine/machinery-system.ts:218`, `engine/machinery.ts:83` | Executed |
| `machineGrounded`/`GROUNDED_CONDITION = 40` blocks binding below condition 40 | Confirmed | source-verified | `engine/machinery.ts:331-332,400-403`; `engine/scheduler/machine-capability.ts:81-92` | Executed |
| Terrain fuel uplift (mud 0.15, frozen 0.05, forced 0.10) is live | Confirmed | source-verified | `engine/machinery.ts:121-140`; `engine/machinery-system.ts:193-203` | Effective |
| Distance fuel at 0.35 L/km against the 300 L tank | **Gap (GT-001)** | source-verified | `catalog/data/equipment.json:257,268`; `catalog/equipment.ts:104`; `engine/machinery-system.ts:54-62,379-398,432-455` | Effective |
| Fuel-out/low-reserve pauses with actionable `refuel` path | Confirmed | source-verified | `engine/machinery-system.ts:253-258,276-288,919-952`; `engine/observe.ts:138-146` | Observable |

## Full trace

**Public tool / action + exact schema.** No condition-specific tool exists; conditions are derived by the tick system. `workWeatherContext` (`engine/machinery-system.ts:97-140`) is internal; the public reads are `get_machinery_status` (`tools/registry/machinery.ts:184-305`, exposes `mudWorkHours`, `weatherWearDeltaPct`, `freezing`, `lowFuelReserve`) and `get_field_status` (trafficability). `refuel` (`tools/registry/machinery-logistics.ts:182-...`) supplies the recovery action. Generated closed schemas via `tools/registry.ts:243-256`.

**Registration / availability predicate.** `createMachinerySystem` is registered in `createStandardSystems` (`engine/systems.ts:157-217`; names at `:136-154`) and ordered after `scheduler` in `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`). `runTick` asserts the exact system set (`tick.ts:80-130`).

**Handler → engine mutation.** Each active `lastProgressTick === clock.ticks` order is read in `createMachinerySystem.run` (`engine/machinery-system.ts:159-260`): `weather = workWeatherContext(...)` (`:174-180`), `wearFactor = freezing ? 2 : 0.5` (`:218`), `applyMachineWear(machine,{hours,wearFactor,weather})` (`:232`, `:249`), and `fuelBurnAgainstReserve` debits the tank (`:241-246`, `:253-258`). The scheduler independently posts the matching fuel cost via `workOrderFuelBurnL` (`engine/scheduler/index.ts:1566-1585`) — both use `fuelRateLPerHour`, which reads `catalog.fuel_l_per_hour` (null for this truck) and falls back to `FALLBACK_BURN_L_PER_H.truck = 10` (`machinery-system.ts:84-90,379-398`). The `0.35 L/km` catalog field is never loaded into `MachineryEquipmentView` (`:54-62`), and no order-distance delta is multiplied by a per-km rate.

**Scheduler / Night caller.** `scheduler` progresses orders and posts costs; `machinery` then applies wear/fuel and breakdowns; `finance` settles cash at Night. `WorkOrderEffectData.trafficOverride` (`engine/scheduler/work-orders.ts`) sets the ×1.5 forced multiplier through `weatherWearMultiplier`.

**Persisted state + invariants.** `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct`, `fuelTankL`, `fuelGrade` are declared machine seams (`engine/machinery.ts:45-55`; `engine/state/land-state.ts:56-58`); `fuelTankL ≤ fuelCapacityL` is enforced at `invariants-foundation.ts:315-321`; resale recomputed on every condition write via `withRecomputedResale` (`engine/machinery.ts:286-298`).

**Observation / alert.** `mudWorkHours >= 2` raises `machine:mud` with `get_field_status` enabling tool (`engine/observe-alerts.ts:940-945`); low reserve raises `FUEL_RESERVE_LOW` (`machinery-system.ts:923-952`); status publishes `usableFuelL` and `setupHint`.

**Ledger / NAV settlement.** `fuelConsumptionPosting` (`engine/machinery.ts:770-794`) debits `fuel` / credits `inventory`, priced by `deliveredFuelPriceCentsPerL` (`:797-808`) from the shared diesel quote (`:843-874`); the scheduler posts the same burn in `postWorkOrderCosts` (`scheduler/index.ts:1212-1261`). Wear lowers condition, which recomputes resale and therefore NAV at `scoring.ts:461-462`.

**Exact source symbols.** `catalog/data/equipment.json:248-268`; `catalog/equipment.ts:104`; `engine/machinery.ts:75-140,175-198,331-332,400-403,770-808,843-874`; `engine/machinery-system.ts:54-62,84-90,97-140,159-260,379-455,919-952`; `engine/scheduler/index.ts:1212-1261,1566-1585`; `engine/scheduler/machine-capability.ts:81-92`; `engine/observe-alerts.ts:940-945`; `engine/tick.ts:26-43`; `engine/systems.ts:136-217`.

**Evidence class.** `source-verified` except catalog row (`committed-artifact`). No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (mud/frost wear and terrain uplift real; distance fuel dead) · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
