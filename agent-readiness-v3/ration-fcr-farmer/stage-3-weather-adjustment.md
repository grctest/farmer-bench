# Stage 3 — Weather adjustment

## Intended behavior

A feed-efficiency agent must react to heat before animals die: thermal bands from the seeded weather path, heat intake factors, water trough/flow sizing, and freeze effects on reserves. `lat.md/livestock-systems#Nutrition and growth` cites `thermalBandsForDay`, `heatIntakeFactor`, `sizeWater` and the freeze-driven shortfall tiers; `lat.md/nutrient-herd-detail#Reserves and mortality` cites `waterFreezeFraction` and `reserveQualityReport`; `lat.md/livestock#Herds` notes the daily tick and mortality checks.

## What works now

- `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-813`) reads the seeded weather path and raises `thermalMortality` at ≥35 °C and `thermalHealthPenalty` from 32 °C; `mitigateThermalLoad`/`shelterThermalRelief` (`:743-871`) cut those bands for built shelter, and the tick calls both (`src/farmbench/engine/livestock-tick.ts:153-158`). Weather is required input, so seedless callers fail loudly rather than silently skipping stress.
- `heatIntakeFactor` (`:723-727`) slides intake from 0.95 at 32 °C to 0.70 at 38 °C; `herdDiscipline` multiplies it into `gainMultiplier` and `yieldMultiplier` with named notices (`src/farmbench/engine/livestock-husbandry.ts:327-348`). Probe at `tMinC: -0.1` confirmed the weather path is live in the reserve readout (`frozenWaterFraction: 0.26`, `alerts: ["water frozen"]`).
- `waterFreezeFraction` (`src/farmbench/engine/livestock-reserves.ts:88-98`) is shared by the tick (`src/farmbench/engine/livestock-tick.ts:182,690`), `water-operations`, `grazing` and husbandry notices; a heated waterer zeroes it. Probe: `manage_water action=fill` with `tMinC` from seeded weather stamped `frozenFraction: 0.26` on `waterQuality`, and `manage_livestock action=reserves` reported `waterQuality: 0.766`, `usableWaterL: 3830` for a 5,000 L reserve.
- `sizeWater` (`src/farmbench/engine/livestock-ration.ts:354-375`) computes required drinker spaces (1 per 10 head dairy/beef, 1 per 20 otherwise) and L/min flow; the water-fill handler records `troughSpaces`/`flowLpm` on `waterQuality` and caps `qualityScore` at 0.7 when undersized (`src/farmbench/tools/livestock/registry-livestock.ts:1112-1164`).
- Forage home-grown feed is weather-driven and budgetable: `manage_forage action=budget|status` reports `coverDays` and alerts (`src/farmbench/tools/registry-work-order-forage.ts:79-149`; `src/farmbench/engine/forage.ts#forageCoverDays`); bales are ordinary `hay`/`silage` lots (`src/farmbench/engine/forage.ts:443-497`) that `homeGrownRationComponents` detects (`src/farmbench/engine/livestock-ration.ts:137-148`).

## What is broken or missing now

- **RF-3 (applies here): water-sizing arguments are undiscoverable.** `troughSpaces`, `flowLpm`, `heatedWater` and `tMinC` do not appear in the published `manage_water` schema keys (`src/farmbench/tools/input-schema-fallbacks.ts:16`). In the probe they worked only when guessed; a schema-trusting agent would fill water without sizing it and never see `WATER_UNDERSIZED`.
- **RF-7 (Medium, PARTIAL): sizing is applied as a one-time score cap plus a flat nightly penalty, not as the published curve.** With `troughSpaces`/`flowLpm` present, `manage_water` caps `waterQuality` at 0.7 (`src/farmbench/tools/livestock/registry-livestock.ts:1130-1134`); nightly `herdDiscipline` adds a flat `+0.5` health penalty when `troughSpaces < ceil(head/perSpace)` (`src/farmbench/engine/livestock-husbandry.ts:247-258`). The `sizeWater` result's `requiredFlowLpm` and graded `WATER_UNDERSIZED` note are returned to the caller but do not drive a continuous intake/yield penalty in the tick. Heat intake is applied, but there is no tool that reports "today's heat factor" before acting.
- Freeze is a leading indicator only in `herdDiscipline` (a notice when `frozenShare > 0.5`, `src/farmbench/engine/livestock-husbandry.ts:260-273`); the actual intake cut is in the tick via `waterAvailability` (`src/farmbench/engine/livestock-tick.ts:689-691,769`). The two do not share a graded factor, so the notice does not quantify the coming loss.
- `buildObservation` does not publish `frozenWaterFraction` or a heat advisory in `herds` (`src/farmbench/engine/observe.ts:684-724`), so weather risk is only visible through an on-demand `reserves` call.

## Exact fixes

1. Add `troughSpaces`, `flowLpm`, `heatedWater`, `tMinC` to the published tool schemas (RF-3) and have `herdDiscipline` consume the full `sizeWater` result — scale `gainMultiplier`/`yieldMultiplier` by the adequacy shortfall instead of the flat 0.5 health hit (`src/farmbench/engine/livestock-husbandry.ts:247-258`, `src/farmbench/engine/livestock-ration.ts:354-375`).
2. Publish `frozenWaterFraction`, today's `heatIntakeFactor` and a `thermalBandsForDay` summary on `HerdObservation` or as a named `weather_feed` opportunity (`src/farmbench/engine/observe.ts:684-724`, `src/farmbench/engine/profit-opportunities.ts`).
3. Have the freeze notice in `herdDiscipline` quote the same `waterAvailability` multiplier the tick applies (`src/farmbench/engine/livestock-husbandry.ts:260-273`, `src/farmbench/engine/livestock-tick.ts:689-691`) so the leading indicator is quantitative.
