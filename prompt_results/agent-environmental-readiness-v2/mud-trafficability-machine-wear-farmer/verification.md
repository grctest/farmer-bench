# Verification

## What was verified

- Soil trafficability thresholds, reason strings and the boolean helper.
- The agronomy write of `field.trafficable`.
- Work-window assessment, its defaults and operation mapping.
- Scheduler pause path and dispatch gate.
- Weather-driven wear and fuel multipliers and their call sites in the machinery Night pass.
- Forced-work override pricing.
- Absence of a trafficability-specific profit driver.

## What was not verified

- No runtime probe, no model provider, no `bun test`, no check chain.
- Actual fraction of saturated days for seed 42 (not re-probed; the design doc is the only evidence).
- Real dispatcher path success for any tool.

## Queries used (scoped to `src/farmbench`, include `*.ts`)

- `trafficable:` and `trafficable`
- `trafficab|isTrafficable|soilTrafficabilityReason|frozen|FROZEN|workWindow` in `scheduler/*.ts`
- `MUD_WEAR_WATER_FRACTION|FROZEN_WORK_TEMPERATURE_C|COLD_WEAR_MULTIPLIER|weatherWearMultiplier|terrainFuelUplift`
- `coverFractionForField`

## Evidence summary

Source-verified at the cited lines. The positive evidence is a complete block/pause/wear loop; the negative
evidence is the permissive default, the cached gate input and the documented rarity of saturation.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, runtime not re-probed.
