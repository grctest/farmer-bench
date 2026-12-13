# Stage 3 - Settings

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:645`) |
| Phase | `*` |
| Schema | hand-written: `cylinderConcaveMm` (0-30), `fanRpm` (400-1500), `groundSpeedKph` (2-12), `rotorSpeedRpm` (min 0), `sieveOpeningMm` (min 0) and aliases (`field-work.ts:671-687`); validation uses `aliasExpandedSchema(inputSchema)` (`registry.ts:371-387`) |
| Handler | `createHarvestWorkOrder` -> `parseHarvestSettingFields` (`registry-work-order-harvest.ts:56-160`) |
| Persisted effect | `effectData.harvest_crop` carries the parsed settings (`registry-work-order-harvest.ts:499-507,776-783`) |
| Settlement consumer | `combineLossFromSettings` in `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion-harvest.ts:834-846`) and zone commit (`crop-zone-commit.ts:388`) |
| Mutation | rotor loss on lot quantity, cracked-grain dockage on lot value, grade |
| Observation | harvest report on the lot (`crackedGrainPct`, `harvestReport`) |

## Bounds and rejection

- Schema bounds and `combineSettingsInBounds` (`harvest.ts:409-431`) agree on
  cylinder 0-30, fan 400-1500, speed 2-12.
- Out-of-range values return `COMBINE_SETTINGS_OUT_OF_BOUNDS` (aggregate) or
  `COMBINE_SETUP_OUT_OF_BOUNDS` (per field) with the bounds in the payload
  (`registry-work-order-harvest.ts:82-104,107-125`).
- Non-numeric values return `VALIDATION_ERROR` (`:107-125`).

## Which loss formula is live

- **Live harvest settlement:** `combineLossFromSettings`
  (`harvest.ts:355-407`). It is called from the completion path and the zone
  path only.
- **Machinery Night path:** `combineRotorLossPct` / `crackedGrainDockPct`
  (`src/farmbench/engine/machinery.ts:1799-1845`) are called in
  `machinery-system.ts:1582-1586`, but only for lots without the
  `combineLossApplied` stamp. Harvest lots are always stamped
  (`crop-completion-harvest.ts:1321`), so this path is shadowed for harvest.

## Verified findings

- **C32-R1 (Low):** the shadowed machinery copy has a unit mismatch -
  `rawLoss - COMBINE_ROTOR_LOSS_BASE_PCT / 100` (`machinery-system.ts:1585`)
  subtracts 0.02 percentage points from a percent value although the constant
  is 2 percent (`machinery.ts:1787,1803`). If the stamp ever stops being set,
  a calibrated combine would keep ~1.98% rotor loss.
- **C32-R2 (Medium):** every setting branch only adds loss
  (`harvest.ts:361-405`: rotor loss rises above 7 kph, low fan, wide concave,
  small sieve; cracked grain rises with tight concave, high fan/rotor, wide
  sieve). Nothing rewards a faster pass: `groundSpeedKph` has no work-rate,
  hours or fuel consumer (grep over `src/farmbench`: only loss, schema,
  verification and persisted effect). The optimum is therefore the minimum
  speed (2 kph) with mid-range fan/cylinder/rotor/sieve - or omitting the
  settings entirely, which yields zero setting loss. Tuning cannot put more
  bushels in the tank than the default; the "edge" is one-sided.

## Stage verdict

**Partially functional.** The settings are exposed, validated, persisted and
consumed, but the tuning mechanic has no upside channel and one duplicate
formula is dead with a unit bug.
