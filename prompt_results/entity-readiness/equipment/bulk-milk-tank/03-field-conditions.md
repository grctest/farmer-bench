# Stage 3 — Best and worst conditions

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — temperature/conditions inputs | source-verified | `engine/dairy-operations.ts#dairyTankTick` (661) is the single tick authority, called from `engine/livestock-tick.ts#advanceHerdForTick` (1544) with `priorTankTempC = herd.tankTempC`, `coolerFailure` from `engine/livestock.ts#updateLivestock` (419), `ambientC = runWx.tMaxC` and `coolerCapacityCPerTick` from the bound tank. `get_dairy_status` publishes `ambientC`, `requiredCapacityCPerTick`, `holdsTarget`. |
| Reachable — real tick and ambient state | source-verified | `weatherForRunDay({seed, climate, yearIndex, day})` supplies `tMaxC` (`livestock.ts:426–431`, `animal-care.ts:1955–1960`); `TANK_TEMP_AMBIENT_C = 20` is the neutral fallback when no weather signal is provided (`dairy-operations.ts:194, 218–222`). A hot ambient above 20 °C is therefore a real state-derived input, not a caller label. |
| Executed — warming toward thresholds | source-verified | `engine/dairy-operations.ts#nextTankTempC` (207): passive heat leak `min(TANK_MAX_PASSIVE_RISE_C=4, (ambient − current) × TANK_PASSIVE_CONDUCTIVITY=0.12)`, failure rise `TANK_TEMP_RISE_PER_TICK_C=3` when `coolerFailure`, removal `coolerCapacityCPerTick` otherwise; result clamped to `[TANK_TEMP_TARGET_C=3, ambient]` and rounded to 0.1 °C. Target 3 (184), safe max 4 (186), full dump 9 (188). The persisted `herd.tankTempC` is written at `livestock-tick.ts:1808`. |
| Executed — weather wear multipliers on forced work | source-verified | `engine/machinery.ts#weatherWearMultiplier` (179): mud ×2.5 (`MUD_WEAR_WATER_FRACTION 0.85`), frozen ×1.6 (`FROZEN_WORK_TEMPERATURE_C 2`), forced/traffic-override ×1.5 (`FORCED_WORK_WEAR_MULTIPLIER` 173), applied in `#applyMachineWear` (265–279) as `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))`. Cold-season `COLD_WEAR_MULTIPLIER = 4` (167) vs 0.5 mild wearFactor is the operating-history input. These are live for field/parlor work orders; the tank's own condition moves via cold exposure and repair (stage 6/8). |
| Effective — buildObservation before pickup | source-verified | `engine/observe.ts#buildObservation` publishes `tankTempC` and `coolingOk`/`dumpShare` through `bulkTankObservation`; `manage_dairy get_dairy_status` adds `holdsTarget`. See BT-HEADROOM-OBS for the missing volume half of the pickup decision. |
| Settled / durable | source-verified | Temperature is persisted on the herd and consumed by both the collect gate (`milkAndBlock` TEMPERATURE at ≤4) and the sale gate (`milkOutletBlock` graded `dumpShare`); invariants on every tick (tick.ts:117). |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| +3 °C/tick warming is real tick/ambient driven | source-verified | `dairy-operations.ts#nextTankTempC`, `#TANK_TEMP_RISE_PER_TICK_C`; `events.json#cooler_failure` (p 0.25, 2 ticks); `livestock.ts:419` |
| 3 / 4 / 9 °C thresholds are live | source-verified | `dairy-operations.ts:184–198`; `#tankDumpShare` (635); `livestock-tick.ts:608–654` |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 apply to wear | source-verified | `machinery.ts#weatherWearMultiplier`, `#applyMachineWear` |
| Observation exposes temperature and headroom-before-pickup | partial | Temperature yes; fill/headroom no — **BT-HEADROOM-OBS** |

## Notes

- The design prose "shaded, ventilated, lid sealed, clean tank, power" is abstracted in code into ambient temperature + cooler capacity + thermostat calibration + tank condition; there are no explicit lid/sun/ventilation booleans. The two worst-case drivers the prompt asks to verify — hot ambient above 20 °C and a failing compressor — are both live (`tMaxC` conduction and the `cooler_failure` event). This abstraction is recorded, not treated as a defect.
- "Power for the compressor" is implicit in `HerdCoolerState.working` / capacity and the priced `service_cooler`/`cool_tank` actions; no separate power-meter seam gates a bulk-tank cooler.

Back to [pack index](README.md).
