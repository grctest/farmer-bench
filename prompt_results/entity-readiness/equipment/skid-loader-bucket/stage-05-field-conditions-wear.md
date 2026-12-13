# Stage 5 - Field conditions and wear

Verdict: **Partial** (source-verified). Mud/frost/forced-site multipliers and the
40-point grounding threshold are real and are applied to whatever machine the
order works, and the loader's 70 L tank pays the 5 L/h burn. But a loader
attachment is stamped with a phantom 70 L tank, so it accrues fuel-regime cold
start risk and can be refuelled even though it never burns fuel as a power unit.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Mud factor 2.5x at water fraction >= 0.85 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`MUD_WEAR_MULTIPLIER`), fed by `src/farmbench/engine/machinery-system.ts#workWeatherContext` from persisted soil water/field capacity | source-verified | Pass |
| Frost factor 1.6x below 2 C | `weatherWearMultiplier` (`FROZEN_WEAR_MULTIPLIER`, `FROZEN_WORK_TEMPERATURE_C`) | source-verified | Pass |
| Forced-site factor 1.5x wear / +0.1 fuel | `weatherWearMultiplier`/`#terrainFuelUplift` when `trafficOverride` | source-verified | Pass |
| Cold-season wear multiplier 4 | `#COLD_WEAR_MULTIPLIER` used in `createMachinerySystem`'s `wearFactor` | source-verified | Pass |
| Grounding at condition < 40 | `#machineGrounded`, `#GROUNDED_CONDITION = 40`; a grounded working machine pauses its order ("machine grounded - service required") and takes no wear | source-verified | Pass |
| 5 L/h burn from the loader's 70 L tank | catalog `skid_loader.fuel_l_per_hour: 5`, `fuel_capacity_l: 70`; `#machineFuelBurnL`; fuel draw only when `isPowerUnit` in `createMachinerySystem`; `postWorkOrderCosts` debits `order.machineId` | source-verified | Pass |
| Attachment has no tank | catalog `skid_loader_bucket.fuel_capacity_l: null` | source-verified | Pass (catalog) |
| Attachment fleet record has no tank | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` gives every `kind: loader` record `defaultFuelCapacityL('loader')` = 70 L and `winterDiesel: false` | source-verified | **Fail** |
| Wear reaches the attachment record | `createMachinerySystem` wears `workingMachineId(...)` (the configured attachment when it has a fleet record) as well as the power unit | source-verified | Pass |
| Overload wear on the loader | `#applyMachineWear` reads `loaderOverloadWearUpliftPct(loadT, ratedLoadT)`, but no caller supplies `loadT` from an order (see `EQ-H1`) | source-verified | **Fail (dead input)** |

## Trace

`scheduler/index.ts` progress -> `workOrderFuelBurnL` + `postWorkOrderCosts`
(fuel/wear ledger legs) -> `createMachinerySystem` Night pass ->
`workWeatherContext` (persisted soil + generated weather) ->
`applyMachineWear` per power unit and working implement -> condition/resale
write through `withRecomputedResale` -> grounded/paused order -> observation
(`infrastructure.machines`) -> maintenance/repair path.

## Gaps

- `EQ-M2` (Medium): attachment fuel stamp. A bucket (and every loader-kind
  attachment) is born with `fuelTankL: 70`, `winterDiesel: false`. It then
  reports `coldStartRiskPct` in freezing weather and can be the target of
  `refuel`, although `createMachinerySystem` only draws fuel when the record is
  the bound power unit. Fix: stamp a tank only for loader rows whose catalog
  `fuel_capacity_l` is non-null, or mark implements as non-fuel-regime.
- Overload wear is only reachable through the same missing order stamps as
  `EQ-H1`.
