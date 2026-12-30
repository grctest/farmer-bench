# 01 — Orientation: can the agent see the soil and the machine?

**Stage question:** do `get_field_status` and `get_machinery_status` give an agent enough state
to decide whether a field is fit and what muddy work has cost?

**Evidence classes:** `runtime-probed`
(`probes/probe-mud-trafficability.seed1.out` → `orientation`, `workWindows.openRead`),
`source-verified` (`src/farmbench/tools/registry/observability.ts`,
`src/farmbench/tools/registry/machinery.ts`, `src/farmbench/engine/observe-views.ts`),
`doc-verified` (`lat.md/crops.md#Soil`, `lat.md/machinery-labor.md#Machinery wear`).

## What the agent gets

### `get_field_status` (runtime, seed 1, day 1, field F-001)

The opening field is `trafficable: true`, `trafficabilityReason: "trafficable"`,
`soilWaterMm: 140`, `soilTempC: 10`, `waterFilledPoreSpace: 0.35`, `soil.texture: "loam"`,
`soil.compaction: 0`. Those are the fields the lens needs, and they are published on every
field row (`observability.ts:621-672`).

`get_field_status` does **not** publish:

- the trafficability thresholds (`TRAFFICABILITY_MAX_WFPS`, `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`);
- the weather-driven wear multiplier (`workWearMultiplier`) or fuel uplift (`terrainFuelUpliftPct`);
- the work-window verdict (that lives in `manage_work_windows` / `get_field_microclimate`).

The observation (`get_observation` → field blocks,
`observe-views.ts:5300-5450`) does publish
`trafficabilityMaxWfps: 0.75`, `trafficabilityMaxWaterFraction: 0.85`,
`workWearMultiplier` and `terrainFuelUpliftPct` — but the agent has to know to look there.

### `get_machinery_status` (runtime, seed 1, day 1)

The tool row carries `condition`, `engineHours`, `fuelTankL`/`fuelCapacityL`, and the two new
mud fields: `mudWorkHours: 0` and `weatherWearDeltaPct: 0`
(`registry/machinery.ts:784`).
It also carries the cold-start surface (`freezing`, `freezingBasis`, `coldStartRiskPct`).

`mudWorkHours` and `weatherWearDeltaPct` start at 0 and are only written after a tick that
applied `weatherWearMultiplier > 1` (`applyMachineWear`,
`machinery.ts:252-280`). The agent can see past
mud exposure but has no pre-work estimate on the machine readout.

### `get_observation` (runtime)

`observation.infrastructure.machines[]` repeats `mudWorkHours` and `condition`
(`observe-views.ts:3983-4020`). The
observation also has a `workWindow` block, but it is built from the same `assessWorkWindow`
call that ignores trafficability for spray (see [03-work-windows.md](03-work-windows.md)).

## What works

- Soil moisture, soil temperature, WFPS, trafficability flag and the reason word are all
  published on the field read, so an agent can tell "frozen" from "saturated" from
  "trafficable" without guessing.
- The machine read publishes condition, engine hours, fuel tank, `mudWorkHours` and
  `weatherWearDeltaPct`, so the cost of a forced pass is observable after it happens.
- The opening state is correctly trafficable (water 140/200 mm, 10 °C, WFPS 0.35), so the
  agent is not blocked at day 1.

## What is broken or missing

1. **No pre-work wear/fuel estimate on `get_field_status`.** The only projection of
   `workWearMultiplier` and `terrainFuelUpliftPct` is inside `get_observation`'s field blocks
   (`observe-views.ts:5440`), and it omits
   the `trafficOverride` multiplier an agent would pay if it deliberately forces wet ground.
2. **Thresholds are invisible from `get_field_status`.** The agent sees a boolean and a word,
   not the 0.85 PAW / 0.75 WFPS ceilings; it cannot compute the drying gap.
3. **`weatherWearDeltaPct` is not a percentage.** `applyMachineWear` stores
   `wearPoints - baseWear` (condition points) under a `...Pct` name
   (`machinery.ts:268-276`). Runtime: forced
   frozen work reported `weatherWearDeltaPct: 2.5049` for a 4.29-point condition loss.
4. **Work-window verdict is opt-in.** `state.extendedSystems.workWindow` is only created by
   `manage_work_windows {action:'enable'}` (`enableWorkWindows`,
   `work-windows.ts:110`). Without it
   `assessWorkWindow` has `smoke = 0` and `lightning = false`; trafficability still gates,
   but the agent does not get the combined read until it enables the seam.
5. **`mudWorkHours` only appears after mud work.** Once a machine has worked a wet field the
   counter accumulates monotonically (never decays), so it is a lifetime exposure flag, not a
   current condition.

## Fixes

- Add `trafficabilityMaxWfps`, `trafficabilityMaxWaterFraction`, `workWearMultiplier`,
  `terrainFuelUpliftPct` and `pendingWorkWindow` to the `get_field_status` row (reuse
  `weatherWearMultiplier`/`terrainFuelUplift` from `machinery.ts`, and the thresholds already
  published on `FieldObservation`).
- Rename `weatherWearDeltaPct` → `weatherWearDeltaPoints` (or multiply by 100 for a true
  percentage) and keep the old key as an alias for compatibility.
- Enable the work-window seam by default in `createRun` / `resolveRunConfig` so
  `workWindow` is not null on a fresh farm.
- Publish `mudWorkHours` with a "last mud work day" stamp so the agent can distinguish a
  historical counter from current exposure.

**Evidence class:** `runtime-probed` (orientation output) + `source-verified`.
