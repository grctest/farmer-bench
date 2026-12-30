# 03 — Best and worst field conditions

## Scope

Trafficability, mud water fraction, frozen ground, forced work, wear,
grounding, fuel burn and rock ingestion for the class-9 combine.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Best conditions | dry, trafficable field; wear multiplier 1; no terrain fuel uplift | `engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift` | source-verified |
| Mud | `waterFraction >= 0.85` → wear ×2.5, fuel +15% | same (`MUD_WEAR_WATER_FRACTION`, `MUD_WEAR_MULTIPLIER`) | source-verified |
| Frozen | `temperatureC < 2` or `freezing` → wear ×1.6, fuel +5% | same (`FROZEN_WORK_TEMPERATURE_C`) | source-verified |
| Forced untrafficable | `trafficOverride` → extra ×1.5 wear, +10% fuel | same (`FORCED_WORK_WEAR_MULTIPLIER`) | source-verified |
| Cold-season factor | Night wear uses `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5) × fuelQuality × fouling` | `engine/machinery-system.ts` wear pass | source-verified |
| Wear formula | `baseWear = hours × wearFactor × 0.1`; `wearPoints = min(5, baseWear × weatherWearMultiplier × (1 + overloadUplift))`; resale recomputed | `engine/machinery.ts#applyMachineWear` | source-verified |
| Grounded | condition < `GROUNDED_CONDITION` (40) → `machineGrounded`; `machineWorkRateFactor` returns 0; capability returns `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`, `repair_machine`); scheduler pauses the order | `engine/machinery.ts`, `engine/scheduler/machine-capability.ts`, `engine/scheduler/index.ts` | source-verified |
| Fuel | `machineFuelBurnL(hours, catalog 45 L/h, uplifts)`; `fuelBurnAgainstReserve` keeps the 5 L floor and sets `dry` | `engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `engine/machinery-system.ts` | source-verified |
| Rock | `rockIngestionOutcome` = 25,000¢ damage + 2 downtime days when `stoneLoad > 0` and the trap is not engaged; posted once by `postHarvestLedger`; `applyHarvestDowntime` sets `outOfService` / `readyTick`; a stone-sensitive extra bill may also apply | `engine/harvest.ts`, `engine/crop-completion-harvest.ts#postHarvestLedger` | source-verified |
| Rock trap | `effectData.rockTrapEngaged` / machine `rockTrap.engaged` avoids the bill/downtime | `engine/crop-completion-harvest.ts` | source-verified |
| Frozen field pause | scheduler re-checks trafficability at wear; non-trafficable frozen field pauses with `FROZEN_GROUND` | `engine/machinery-system.ts` | source-verified |

## Findings

- No new defect in the weather/wear/fuel math; the formulas match the prompt.
- `groundSpeedKph` does not change the harvest work rate; see stage 2.
- C9-11 (Low) breakdown downtime is not condition-based.

## Status

- Best/worst conditions, grounding, fuel and rock: **source-verified**.
- Runtime: not probed.
