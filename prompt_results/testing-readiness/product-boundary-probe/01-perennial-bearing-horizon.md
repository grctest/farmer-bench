# 01 - Perennial bearing horizon

Requirement: the perennial helper must not return an arbitrary years-to-bearing value (`lat.md/crops.md#Orchard and perennial husbandry`).

## Source (source-verified)

`src/farmbench/engine/perennial-blocks.ts`:

- `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 (110). The horizon is derived from the calendar, not a literal.
- `PERENNIAL_PROFILES` (113-199) publishes apple 4, grape 3, peach 3, cherry 5 and strawberry 1 `bearingAgeYears`, with establishment/prune/thin cost, yield and price fields. The header calls them "published perennial profiles with provisional management bands".
- `perennialBlockView` (1524-1602) computes `ageYears = yearIndex - establishedYearIndex + 1`, `yearsToBearing = max(0, bearingAgeYears - ageYears)`, and publishes `horizonYears` plus `bearsWithinHorizon = yearsToBearing <= horizonYears`. The bearing flag is `yearsToBearing === 0`.
- `harvestBlock` (962-1118) recomputes `age` the same way and refuses with `NOT_BEARING` (981), also refusing the establishment day (982-987) and a second harvest (`ALREADY_HARVESTED`, 977-998).
- The strawberry profile is the only one registered as provisional: `FAST_BEARING_PERENNIAL_PROVISIONAL` (206-213) and the `perennial-fast-bearing-yield-price` row in `src/farmbench/catalog/source-register.ts` (1425-1438, 1608), with a 50% haircut applied to its first-year lot (1054-1063).

## Runtime (seed 1, play script)

`get_perennial_profiles` returned `bearingAgeYears` and `yearsToBearing` equal to the profile values (apple 4, grape 3, peach 3, cherry 5, strawberry 1), `inHorizonSaleOutlet: null` and `noMonetizationPath: true` for the four juvenile perennials, and `inHorizonSaleOutlet: "sell_perennial_fruit"`, `noMonetizationPath: false` for strawberry. No arbitrary constant was synthesized; the horizon is reported alongside the bearing age.

`get_perennial_status` on a farm with no blocks returned `{blocks: [], alerts: 0, horizonWarning: null}` - a documented absence, not an invented block.

## Note

The four orchard profiles' bearing ages, yields, prices and costs are engine literals that are not in the source register or calibration bands; only the strawberry constant is disclosed as provisional. See finding F3.
