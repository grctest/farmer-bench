# Stage 3 — Best and worst field conditions

**Verdict for this stage: fully functional (source-verified).**

## Requirement

Best: dry trafficable site inside the 70 L tank. Worst: mud (water fraction
≥0.85, ×2.5), frozen ground <2 °C (×1.6), forced untrafficable (×1.5).
`applyMachineWear` computes
`min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; cold-season
`wearFactor` 4 vs warm 0.5; `machineGrounded`/`GROUNDED_CONDITION` stop work;
`machineFuelBurnL` debits 5 L/h.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Wear formula | pass | source-verified | `src/farmbench/engine/machinery.ts#applyMachineWear` | `baseWear = hours*wearFactor*0.1`; `wearPoints = min(5, baseWear*weather*mult*(1+overloadUplift))` |
| Mud multiplier | pass | source-verified | `#weatherWearMultiplier` | water fraction ≥ 0.85 → 2.5 (const `MUD_WEAR_WATER_FRACTION`, `MUD_WEAR_MULTIPLIER`) |
| Frozen multiplier | pass | source-verified | `#weatherWearMultiplier` | `temperatureC < 2` or `freezing` → 1.6 |
| Forced untrafficable | pass | source-verified | `#weatherWearMultiplier` | `trafficOverride` → ×1.5; fuel uplift +0.10 via `#terrainFuelUplift` |
| Cold vs warm wearFactor | pass | source-verified | `src/farmbench/engine/machinery-system.ts` (Night wear pass), `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | `wearFactor = (freezing ? 4 : 0.5) × (1+quality) × (1+fouling)` |
| Grounded stops work | pass | source-verified | `src/farmbench/engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION` (40) | activation gate `MACHINE_OUT_OF_SERVICE`; `#machineWorkRateFactor` returns 0 below 40; Night pass pauses bound order |
| Fuel burn 5 L/h | pass | source-verified | `src/farmbench/engine/machinery.ts#machineFuelBurnL`; `equipment.json` `fuel_l_per_hour: 5`; `machinery-system.ts#workOrderFuelBurnL` | burn applied via `fuelBurnAgainstReserve` |
| Mud/frost terrain fuel | pass | source-verified | `#terrainFuelUplift` | mud +0.15, frozen +0.05, override +0.10 |
| Frozen ground pauses order | pass | source-verified | `src/farmbench/engine/machinery-system.ts` (`soilTrafficabilityReason === 'frozen'`, `frozenPaused`) | `FROZEN_GROUND` notice; pauses as `paused_operator`, resumes via `get_field_status` |
| Weather input is state-derived | pass | source-verified | `#workWeatherContext` | reads field soil temperature/waterMm over field capacity, falling back to `weatherForRunDay` |

## End-to-end trace

- **Tool surface**: field work is scheduled with `start_work_order` and activated
  with `activate_work_order`; conditions are read with `get_field_status`.
- **Effect of worst conditions**: on the machinery Night pass (and on per-tick
  wear), hours worked on a muddy field multiply condition loss by 2.5; a frozen
  field blocks travel (paused) unless the order carries `trafficOverride`, which
  instead multiplies wear by 1.5. Cold-season work uses `wearFactor = 4` and a
  daily `weatherWearMultiplier` if the field is frozen, so a cold winter pass
  can move condition 8× faster than a warm dry one.
- **Observation**: notices `FROZEN_GROUND`, `MACHINE_GROUNDED`,
  `FUEL_RESERVE_LOW`; status exposes `mudWorkHours`, `weatherWearDeltaPct`,
  `appliedWearMultiplier`, `grounded`.
- **Persistence**: condition and resale written by `withRecomputedResale`;
  `mudWorkHours` is additive state.
- **Invariant**: `assertStateInvariants` bounds condition 0..100.

## Note on bucket / tyre physics

`configure_machine` accepts `ballastKg` and `tyrePressureKpa` within
`MACHINE_PHYSICS_BOUNDS`. For the loader these values are persisted but are not
read by `applyMachineWear` or `machineFuelBurnL`; only loader overload
(`loaderOverloadWearUpliftPct`) feeds wear. This is recorded under F-02.

