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

## Enhancement pass

- **Re-verified (source-verified):** `assessWorkWindow` default and the read tool's
  `field?.trafficable ?? true` (`src/farmbench/engine/work-windows.ts:189-193`;
  `src/farmbench/tools/registry/work-windows.ts:48`); the operation mapping (`work-windows.ts:331-338`);
  `createWorkOrder` as a pure builder (`scheduler/work-orders.ts:569-656`) and the wrapper gate
  (`tools/registry-work-orders.ts:653-657`); the scheduler's cached-boolean gates
  (`scheduler/index.ts:613,893,1156,1626,1706`); the frozen-only machinery Night pause
  (`machinery-system.ts:298-307,629-640`); the soil gate and ceilings (`soil.ts:402,410,464-474`);
  wear/fuel multipliers (`machinery.ts:172-238`) and the fuel helper (`machinery.ts:1458-1489`);
  `coverFractionForField` (`soil.ts:1369-1377`).
- **Could not be re-verified:** the fraction of saturated days for seed 42 (needs a runtime probe;
  the design doc's ~95% figure no longer matches the 0.85/0.75 ceilings).
- **Queries used:** grep `trafficable|trafficOverride|trafficableSourceTick` over
  `src/farmbench/engine` and `src/farmbench/engine/scheduler`; grep
  `MUD_WEAR|FROZEN_WEAR|FORCED_WORK|COLD_WEAR_MULTIPLIER|weatherWearMultiplier` over
  `src/farmbench/engine/machinery.ts`; reads of `lat.md/weather.md:59-65` and the cited sources.
- **Evidence-class summary:** all material claims source-verified; F5's rarity claim downgraded to
  Needs-runtime (historical doc assertion); no runtime-probed or committed-artifact evidence added.
  Dispositions: confirmed 6, corrected 1, invalidated 0, new 1.
