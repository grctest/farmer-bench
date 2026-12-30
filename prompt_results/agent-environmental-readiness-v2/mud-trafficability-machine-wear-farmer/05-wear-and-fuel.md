# 05 — Wear and fuel: does muddy or frozen work cost more?

**Stage question:** do `applyMachineWear` and `machineFuelBurnL` add real weather-driven wear
and fuel burn when a machine works saturated or frozen ground?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` → `wearPure`,
`forcedPass`), `source-verified` (`src/farmbench/engine/machinery.ts`,
`src/farmbench/engine/machinery-system.ts`,
`src/farmbench/engine/scheduler/index.ts`),
`doc-verified` (`lat.md/machinery-labor.md#Machinery wear`,
`lat.md/machinery-labor.md#Fuel and logistics`).

## The mechanics as written

`MachineWeatherContext` carries `waterFraction`, `temperatureC`, `trafficabilityReason`,
`freezing` and `trafficOverride` (`machinery.ts:127-146`).
Two exported helpers turn it into cost:

| Helper | Warm | Muddy (`waterFraction ≥ 0.85`) | Frozen (`temp < 2 °C`) | Forced (`trafficOverride`) |
|---|---|---|---|---|
| `weatherWearMultiplier` | 1 | 2.5 | 1.6 | ×1.5 on top of the base |
| `terrainFuelUplift` | 0 | +0.15 | +0.05 | +0.10 on top |

`applyMachineWear` (`machinery.ts:252-283`):

```
baseWear   = hours * wearFactor * 0.1
wearPoints = min(5, baseWear * weatherWearMultiplier(weather) * (1 + overloadUplift))
condition  = max(0, condition - wearPoints)
```

`machineFuelBurnL` multiplies hours × rate by `(1 + calibration + terrain + quality)`
(`machinery.ts:1627-1655`).

`createMachinerySystem` builds the moving-part `wearFactor` as
`(freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUplift) * (1 + foulingUplift)`
(`machinery-system.ts:466-489`) with
`COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:154`), and
resolves the field soil through `workWeatherContext`
(`machinery-system.ts:166-214`). That same
context feeds the on-board fuel draw (`machinery-system.ts:387-410`).

## Measured effect — pure helpers (`wearFactor 0.5`, 4 h)

| Context | Wear multiplier | Condition loss | Fuel uplift |
|---|---|---|---|
| Warm | 1.0 | 0.20 | 0 |
| Frozen (−1 °C) | 1.6 | 0.32 | 5% |
| Muddy (`waterFraction 0.9`) | 2.5 | 0.50 | 15% |
| Muddy + forced | 3.75 | 0.75 | 25% |

`machineFuelBurnL(4, 14, 0, 0, 0) = 56 L`; with the mud uplift it is `64.4 L`.

## Measured effect — dispatcher (`row_crop_tractor_150`, `chisel_plow_12ft`, till)

| Context (day) | Hours | Condition loss | Rate | `mudWorkHours` | Fuel | L/h | `weatherWearDeltaPct` |
|---|---|---|---|---|---|---|---|
| Warm, trafficable (150) | 5.66 | 0.283 | 0.050/h | 0 | 87.96 L | 15.54 | 0 |
| Muddy but **trafficable** (`waterMm 175`, 150) | 5.66 | 0.708 | 0.125/h (2.5×) | 5.66 | 99.84 L | 17.64 | 0.4245 |
| Saturated, forced (`waterMm 200`, 150) | 5.66 | 1.061 | 0.188/h (3.75×) | 5.66 | 107.77 L | 19.04 | 0.7783 |
| Frozen, forced, winter diesel (300) | 4.47 | 4.294 | 0.960/h (19.2×) | 4.47 | 78.90 L | 17.64 | 2.5049 |

Fuel ratios match the helper chain: warm ×1.000, mud ×1.135, saturated-forced ×1.225,
frozen-forced ×1.135. So the wear and fuel terms are real, weather-driven and paid through
the normal toll.

The muddy-trafficable row is the most important: the field is **trafficable** (`waterMm` 175,
reason `trafficable`) and the agent paid 2.5× wear and +13.5% fuel without any override. That
is the "wet field you should wait on" that the lens is about — and on this calibration the gate
still says go.

## What works

- Both helpers are live and service the real dispatcher: `applyMachineWear` is called from
  `createMachinerySystem`, `workOrderFuelBurnL` from the scheduler and the machinery tick.
- The weather multipliers stack as documented and are observable after a pass
  (`mudWorkHours`, `weatherWearDeltaPct`).
- A frozen field with summer diesel is refused at activation (`COLD_START_REFUSED`) before any
  wear is posted — see [06-consequence.md](06-consequence.md).

## What is broken or missing

1. **Mud is measured on a different basis from trafficability.** `MUD_WEAR_WATER_FRACTION`
   compares `waterMm / fieldCapacityMm` ≥ 0.85 (`machinery.ts:147`),
   while `isTrafficable` compares plant-available water fraction ≥ 0.85
   (`soil.ts:469-471`). For the loam (fc 200, wp 80)
   the mud band starts at 170 mm and the block at 182 mm, so a field can be "muddy" (2.5×
   wear) and still trafficable. Runtime confirms it.
2. **The 5-point/tick cap flattens the frozen penalty.** `Math.min(5, ...)` caps a single
   tick's loss (`machinery.ts:262-266`). At
   0.96 pts/h on a long frozen pass the cap binds and extra hours are free.
3. **`weatherWearDeltaPct` is not a percentage** — it is `wearPoints - baseWear` in condition
   points (`machinery.ts:271-274`).
4. **No pre-work cost preview** — see [01-orientation.md](01-orientation.md). The agent sees
   the multiplier only in `get_observation` field blocks, not in `get_field_status` and not
   scaled by an override.
5. **No fuel uplift for wastewater load / tyre pressure.** `terrainFuelUplift` only knows
   `waterFraction` and `temperatureC`; compactive wheel-ballast or tyre-pressure packages
   priced elsewhere do not affect this term.

## Fixes

- Derive the mud flag from the same `plantAvailableWaterFraction` the gate uses (or expose
  both bands deliberately), and publish `workWearMultiplier` on `get_field_status`.
- Replace the flat 5-point cap with a per-tick cap that scales with the multiplier or apply
  the multiplier to the cap.
- Rename `weatherWearDeltaPct` → `weatherWearDeltaPoints` (or multiply by 100) and add unit
  tests pinning `2.5`, `1.6`, `1.5` and the stacked values.
- Add a `dryBeforeWork` hint in `get_field_status` when `0.85 <= PAW < 0.9` (mud band).

**Evidence class:** `runtime-probed` + `source-verified` + `doc-verified`.
