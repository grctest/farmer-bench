# Stage 5 — Wear and fuel

Question: does muddy or frozen work add real wear and fuel burn?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts` defines `MUD_FUEL_UPLIFT` (0.15),
  `FROZEN_FUEL_UPLIFT` (0.05) and `FORCED_WORK_WEAR_MULTIPLIER` (1.5); `terrainFuelUplift`
  returns the mud/frozen uplift, and `applyMachineWear` multiplies the base wear by 1.5 when
  `context.trafficOverride === true`.
- **source-verified** the scheduler passes `trafficOverride: trafficOverrideFor(order)` into
  both `workOrderFuelBurnL` and the forced weather context, so forced work pays both.
- **source-verified** `COLD_WEAR_MULTIPLIER` (4) also applies in freezing conditions in the
  machinery Night pass, so frozen work is charged twice on the wear side (frozen uplift plus
  cold multiplier).

## Gaps

- Uplifts apply only when the order is *forced*; a work order that runs while the field is
  trafficable pays no mud term even if it just rained. The weather context, not the soil, is
  what the uplift reads.
- The multipliers are private constants (not exported), so no readout quotes them.

## Fix

- Export the three uplift constants and publish them on `get_action_capacity` so an agent can
  price a forced pass before choosing it.
