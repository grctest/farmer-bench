# Stage 01 — Driver inventory

## What the docs promise

`lat.md/runner-scripts.md#Lifecycle drivers` says `LifecycleDriverId` spans 24 ids, includes `oracle_partial`, year-loop strategies, and the scripted/crops-only loops, and that `LIFECYCLE_DRIVERS` is the canonical registry.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#LifecycleDriverId` declares 25 literals and `#LIFECYCLE_DRIVERS` lists 25 descriptors. All expected categories are present:

- no-op/null aliases: `noop_loop`, `null`
- scripted/crops-only: `scripted_farm_year`, `crops_only`, `protected_cultivation_year`
- domain loops: `dairy_day_loop`, `cattle_year_loop`, `apiary_season_loop`, `custom_hire_year`, `aquaculture_year`
- year strategies: `survivalist`, `greedy_leveraged`, `oracle_partial`, `cash_out`, `risk_first_insurance`, `malting_contract_year`, `tenant_farmer`, `environmental_steward`, `environmental_neglect`, `compound_disaster_year`, `heat_dome_response`, `nuisance_complaint`, `credit_response`, `flood_response`, `flood_neglect`

Fixed-seed probe (`bun /tmp/fbprobes/lifecycle2.ts`) imported the public barrel first and reported:

```
drivers 25 bands 24
missingBands [ "protected_cultivation_year" ]
```

## Verdict

**Broken alongside the docs.** The inventory is complete in terms of intended drivers, including `oracle_partial`, but the published count "24 ids" is stale: there are 25 declared ids. The dispatch switch in `#runLifecycleDriver` does handle `protected_cultivation_year` via `protectedCultivationSeasonDaily`, so the driver is runnable even though it has no band.

## Fix

Update the `lat.md/runner-scripts.md#Lifecycle drivers` count from 24 to 25 and either add a `protected_cultivation_year` band or explicitly mark it non-banded in the registry. Adding a band is required for the coverage guard to pass.
