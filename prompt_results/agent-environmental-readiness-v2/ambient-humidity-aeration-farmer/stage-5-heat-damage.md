# Stage 5 - Heat damage: does over-drying dock grade at settlement?

## What works (source-verified)

- `heatDamageShare` returns 0 at or below `MAX_DRYING_AIR_TEMP_C` (60 C) and a bounded share above
  it, scaled by excess temperature, grain wetness and exposure hours
  (`src/farmbench/engine/drying.ts#heatDamageShare`); `cropHeatDamageShare` applies the 35 C
  dry-bean ceiling (`#cropHeatDamageShare`, `#maxDryingAirTempCForCrop`).
- The `dry_batch` handler plans `heatDamageShare` from the persisted dryer temperature and the
  accepted batch, and the plan's heat share is applied through `dryingHeatDamageApplies` and the
  lot's `heatDamageApplied` marker (`src/farmbench/tools/registry/storage.ts`).
- `effectiveDryingAirTempC` clamps a persisted setting to 0-120 C, so a dryer configured hot would
  be priced with damage.

## What is broken or missing

- **Unreachable in the live path.** `effectiveDryingAirTempC` returns the 60 C ceiling when the
  persisted dryer has no `airTemperatureC`, and no tool ever writes `dryer.airTemperatureC`
  (caller `dryingTempC` is ignored and echoed). Since `heatDamageShare` is 0 at exactly 60 C, the
  heat-damage branch can never fire for an agent - the stage is dead unless a save is loaded with a
  hotter dryer.
- No aeration heat effect exists at all (aeration does not burn grain), which is fine, but the
  contrast "dryer can damage, aeration cannot" is never quoted to the agent.

## How to fix

1. Add a dryer temperature control (bounded above the ceiling) so an agent can choose a hot, fast
   batch and pay the dockage, or default the persisted dryer to a sub-ceiling temperature.
2. Quote the expected heat-damage share before the batch (dry-run style) with the ceiling.
3. Keep the dry-bean 35 C ceiling visible in the refusal/quote.
