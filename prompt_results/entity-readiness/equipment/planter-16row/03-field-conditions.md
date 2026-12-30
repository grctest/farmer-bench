# 03 — Best and worst field conditions

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Trafficability gate | `src/farmbench/tools/registry-work-order-planting.ts:923` | legacy and zoned planting refuse an untrafficable field with `FIELD_NOT_TRAFFICABLE` and `soilTrafficabilityReason`; order stays unpaused/refused without mutating state | source-verified |
| Forced work | `trafficOverride` on the work order | sets forced work on untrafficable ground and prices extra wear/fuel into the order | source-verified |
| Wet/frozen refusal | `machineGrounded` / `GROUNDED_CONDITION = 40` | machine below condition 40 cannot be activated (`MACHINE_GROUNDED`); frozen soil pauses the order (§06) | source-verified |
| Wear multipliers | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | `MUD_WEAR_MULTIPLIER = 2.5`, `FROZEN_WEAR_MULTIPLIER = 1.6`, `FORCED_WORK_WEAR_MULTIPLIER = 1.5`; multiplied into `applyMachineWear` | source-verified |
| Fuel uplift | `terrainFuelUplift` | `MUD_FUEL_UPLIFT = 0.15`, `FROZEN_FUEL_UPLIFT = 0.05`, `FORCED_WORK_FUEL_UPLIFT = 0.1` | source-verified |
| Field read | `src/farmbench/engine/observe.ts#buildObservation` | per-field `trafficable`, `soilWaterMm`, `soilTemperatureC` published before commitment | source-verified |
| Compaction gate | `compactionAfterPass` (`src/farmbench/engine/crop-completion.ts`) | heavier implement weight raises post-pass compaction; `weatherWearMultiplier` mud check on `waterFraction` | source-verified |

## Trace

`get_field_status` / `buildObservation` → exposes `trafficable`, `soilWaterMm`,
`soilTemperatureC` → `create_planting_work_order` refuses `FIELD_NOT_TRAFFICABLE`
unless `trafficOverride` → scheduler pauses on frozen soil / ungrounded machine →
`applyMachineWear` multiplies mud ×2.5, frozen ×1.6 and forced ×1.5 into wear
(min 5 points per event) and `terrainFuelUplift` into tractor fuel burn.

## Finding

- **No new finding.** The wet/frozen/forced multipliers and the trafficability
  gate are live and consumed. One caveat carried to the capacity stage: there is
  no per-acre condition/moisture cost scaling beyond wear/fuel; the 9 ac/h rate
  is a flat catalog figure (see stage 05).

## Verdict rationale

The prompt's worst-case gates (untrafficable, wet, frozen, forced) all
short-circuit the planting order or multiply into persistent wear and fuel.
