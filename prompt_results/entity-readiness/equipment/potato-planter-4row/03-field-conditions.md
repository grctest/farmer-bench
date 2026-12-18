# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 wear multipliers | `engine/machinery.ts#weatherWearMultiplier` (179–202); constants `MUD_WEAR_MULTIPLIER=2.5` (163), `FROZEN_WEAR_MULTIPLIER=1.6` (165), `FORCED_WORK_WEAR_MULTIPLIER=1.5` (173) | source-verified | Confirmed (mud when `waterFraction ≥ 0.85`; frozen when `temperatureC < 2` or `freezing`) |
| Cold-season `wearFactor` 4 vs in-season 0.5 | `engine/machinery-system.ts:438–440`: `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct)`; `machinery.ts#COLD_WEAR_MULTIPLIER = 4` (167) | source-verified | Confirmed; live wear input to `applyMachineWear` |
| `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))`, persists hours/condition | `machinery.ts#applyMachineWear` (265–295) | source-verified | Confirmed; recomputes resale via `withRecomputedResale` |
| `machineGrounded`/`machineWorkRateFactor` use persisted condition; 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40 | `machinery.ts#machineGrounded` (722–724), `#machineWorkRateFactor` (375–382), `#GROUNDED_CONDITION=40` (651) | source-verified | Confirmed; live in machinery-system and scheduler |
| Trafficability, stone class, soil temperature and frost risk reach `buildObservation` before commit | `engine/observe.ts#FieldObservation` fields `trafficable/trafficabilityReason` (1037–1169), `soilTemperatureC` (1068), `stoneLoad/stoneCeiling/stoneBruiseRiskPct` (1153–1157), `frostPocketOffsetC/frostDamagePct` (1234–1244); `engine/soil.ts#isTrafficable` | source-verified | Confirmed; `get_field_status` and compact observation publish these reads |
| Frost/trafficability pause rather than silently wear | `machinery-system.ts:275–304` (`frozenPaused`), 626–637 (`FROZEN_GROUND` notice), 531–552 (grounded pause); committed regression `#PP4-13` pins it (committed-artifact) | source-verified | Confirmed; `trafficOverride` continues with priced wear/fuel (`terrainFuelUplift`) |
| Terrain fuel uplift mud 0.15 / frozen 0.05 / forced 0.1 | `machinery.ts#terrainFuelUplift` (205–224) | source-verified | Confirmed |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `get_field_status`, `get_observation`, `get_crop_guide` (read-only, phase `*`); `plant_field`/work-order creation with optional `trafficOverride` in `effectData`; `manage_work_windows` (`workWindowToolEntries`) to read the cached smoke/lightning/trafficability seam.
- **Registration / availability.** Reads are phase `*`; `manage_work_windows` order 108 reads `enable`/`read`; field-work tools refuse closed spray/harvest windows with `WORK_WINDOW_CLOSED`.
- **Handler.** `workWeatherContext` (`machinery-system.ts:159`) resolves field soil water/temperature and work-window flags; `weatherWearMultiplier`/`terrainFuelUplift` price the pass; `soilTrafficabilityReason(field.soil) === 'frozen'` pauses unless `trafficOverride`.
- **Engine mutation.** `applyMachineWear` writes lower condition and recomputed resale, `engineHours`, and optional `mudWorkHours`/`weatherWearDeltaPct`; `fuelBurnAgainstReserve` draws fuel. A paused order gets `pausedReason` and no wear/hours on that tick.
- **Scheduler/Night caller.** `createMachinerySystem.run` evaluates every order with `lastProgressTick === clock.ticks`; frozen/grounded/dry/breakdown pausing happens in the same pass; notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW` are added once.
- **Persisted state / invariants.** Field `soil.temperatureC`, `waterMm`, `saturation`, `stoneLoad`, `trafficabilityReason`; work-order `pausedReason`, `trafficOverride`; machine `condition`, `engineHours`. Invariants check finite/bounded values.
- **Observation/alert.** `buildObservation` publishes the field reads above plus work-window alerts with enabling tools (`manage_work_windows`, `install_tile`).
- **Ledger/NAV settlement.** Forced work prices extra wear and fuel into the order; no free pass through mud/frost.
- **Exact symbols.** `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#COLD_WEAR_MULTIPLIER`, `#machineWorkRateFactor`; `machinery-system.ts#createMachinerySystem`, `#workWeatherContext`; `observe.ts#FieldObservation`.

## Best/worst

- **Best:** trafficable, frost-free, stone-free seedbed at proper soil temperature with seed pieces and N ready → multiplier 1.0, full 0.8 efficiency, no pause.
- **Worst:** mud (waterFraction ≥ 0.85) ×2.5; frozen soil (<2 °C) ×1.6 plus cold-season wearFactor 4 and a `FROZEN_GROUND` pause; forced untrafficable work ×1.5 extra wear and +0.1 fuel uplift; grounded unit (condition <40) stops the order with `MACHINE_GROUNDED`.

Back to [index](README.md).
