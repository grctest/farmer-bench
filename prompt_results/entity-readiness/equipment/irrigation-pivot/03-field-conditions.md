# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | wear/grounding/fuel helpers exported from `engine/machinery.ts`; status publishes condition, grounded, fuel regime |
| Reachable | PASS | Night machinery pass reads persisted field weather/soil for every operating order |
| Executed | PASS | `applyMachineWear`, `fuelBurnAgainstReserve`, `machineGrounded`, `breakdownHazard` invoked in `createMachinerySystem` |
| Effective | PASS | condition, hours, fuel tank and work-order pause all change |
| Observable and recoverable | PASS | notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`; enabling tools named |
| Settled and durable | PASS | resale recomputed through `withRecomputedResale`; invariants bound field water/conditions |
| Repeatable and economical | NOT VERIFIED | no fixed-seed mud/frost/freeze run executed |

## Complete trace

- **Public tool/action and schema.** No dedicated condition tool; conditions enter through `irrigate_field` (field id/depth), `get_field_status`, `get_machinery_status`, `manage_work_windows`. Field soil/water and weather are persisted state, not caller quantities.
- **Registration/availability.** `fieldWorkToolEntries` and `observabilityToolEntries` are phase-aware; helpers are exports with no registry entry (correct — they are engine authorities).
- **Handler/engine mutation.** `weatherWearMultiplier` uses water fraction ≥0.85 → 2.5× mud, temperature <2 °C or `freezing` → 1.6× frozen, with `trafficOverride` 1.5×. `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overloadUplift))`; the Night caller sets `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER=4 : 0.5) × (1+fuelQualityUpliftPct)`. Grounding uses `GROUNDED_CONDITION=40`. `machineFuelBurnL(hours, catalog fuel_l_per_hour=12, uplifts)` then `fuelBurnAgainstReserve` draws only above the 5 L reserve; a dry tank pauses the order without accruing wear/hours on the dry tick.
- **Scheduler/Night caller.** `machinery-system.ts#createMachinerySystem` (~380–528) runs wear/fuel/breakdown per operating order; lines 531–602 pause bound orders on `frozen_ground`, grounding, breakdown and `machine refuel — tank dry`. `work-windows.ts#workWindowGate` and `soil.ts#isTrafficable` (freeze <2 °C, ~95% field-capacity wet threshold) gate field work earlier in the tick.
- **Persisted state/invariants.** `machine.condition`, `engineHours`, `fuelTankL`, `mudWorkHours`, `weatherWearDeltaPct`; field `soil.waterMm`, `fieldCapacityMm`, `wiltingPointMm`; `workOrders[].status='paused_operator'` with reason. `assertStateInvariants` bounds conditions 0–100 and non-negative fuel/water.
- **Observation/alert.** `get_machinery_status` exposes `grounded`, `condition`, `freezing`, `coldStartRiskPct`, `usableFuelL`, `lowFuelReserve`, `fuelCapacityL`, `pumpRateLPerHour`, `weatherWearDeltaPct`. Notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`; `workWindowAlerts` codes `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`.
- **Ledger/NAV settlement.** Condition loss writes resale through `withRecomputedResale`→`realisticResaleValueCents`; fuel expense posts `fuel`/`inventory` at completion from the delivered price; no cash for a refused pass.

## Entity-specific checks

- Best case: field near capacity but below it with an ET deficit worth closing → feasibility passes, delivery factor = stage weight × uniformity × setback, soil water rises toward `fieldCapacityMm`.
- Worst case A (saturated): `checkIrrigationFeasibility` returns `SOIL_SATURATED` when `waterMm >= fieldCapacityMm` before any permit/well/energy accounting; caller state unchanged.
- Worst case B (waterlogged/mud): `weatherWearMultiplier` 2.5× and `terrainFuelUplift` 0.15 for water fraction ≥0.85; `FORCED_WORK_WEAR_MULTIPLIER` 1.5× on override.
- Worst case C (frozen): `frozen_ground` pause, `machineGrounded` if condition <40, `FROZEN_GROUND` notice naming `get_field_status`; cold-season wear 4× vs 0.5× warm verified at `machinery-system.ts` ~438–440.
- `applyMachineWear` and `breakdownHazard` formulas match the prompt exactly (`machinery.ts` ~265–311); breakdown cap 0.25 standalone and 0.6 under neglect/cold via `machineBreakdownProbability`.
- Pump fuel burn is debited through `machineFuelBurnL` against the pivot's own 100 L tank (`fuelRateLPerHour` reads the catalog 12 L/h; `fuelTankL !== undefined` and `isPowerUnit` hold for a bound pivot).

## Findings

- None stage-specific. Pack-wide PV-01 (rate dead) affects the "best rate" case but is recorded at stages 2/4.

Back to the [pack index](README.md).
