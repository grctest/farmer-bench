# Wet-soil nitrogen loss farmer - environmental readiness audit (re-audit)

Lens: saturated warm soils mineralize, denitrify and leach nitrate, so
rainfall-driven N loss rewrites the fertility budget. Persona: an AI agent
running a fixed-seed 365-day season (four phases a day, 1,460 ticks) through
the public tool surface, watching soil N pools, timing applications around
wet-spring retention and reconciling applied N against mineralization,
denitrification and leaching.

Evidence labels: **source-verified** (read in current `src/`),
**committed-artifact** (reference docs or tests in the tree),
**runtime-probed**, **historical** (an earlier report). No runtime probe was
run in this re-audit: no tests, no full check chain and no 365-day simulation
were executed. Everything here is a static read of `lat.md`, `README.md`,
`src/` and committed reference artifacts. The repo carries uncommitted
remediation changes; this report describes the working tree as found.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-soil-n-orientation.md](01-soil-n-orientation.md) |
| 2 | [02-weather-mineralization.md](02-weather-mineralization.md) |
| 3 | [03-denitrification-leaching.md](03-denitrification-leaching.md) |
| 4 | [04-drainage-interaction.md](04-drainage-interaction.md) |
| 5 | [05-mass-balance.md](05-mass-balance.md) |
| 6 | [06-yield-profit.md](06-yield-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The N cycle is real and reconciled, and the previous audit's two High findings
are fixed in the current tree: the three daily N process rates are scaled by the
tick hours (`hoursScale`), tile drainage is called with `hours: 6`, and
wet-spring retention now reaches settlement through
`nitrogenRetentionForApplication` on both whole-field and zoned paths. The
prompt's post-remediation note claiming the quarter-day rate inflation remains
is stale against `src/farmbench/engine/soil.ts`.

What remains is mostly decision integrity rather than plumbing: the wet-spring
factor is still chosen by the caller (defaulting to a bone-dry spring) and now
has settlement teeth; controlled drainage inverts the tile threshold and drains
below field capacity; mineralization feeds an ammonium pool that never
nitrifies, so it is exempt from the loss curves; and the N readouts use a 0.6
onset while settlement uses 0.5. Disposition of the previous report: 3 resolved
(H1, H2, L1), 1 partially resolved (M2), 2 still present (M1, L2), 9 new. Open:
12 findings - 3 High, 5 Medium, 4 Low, none Critical.

## Key sources

- `src/farmbench/engine/soil.ts` - `updateSoilWithFlux`,
  `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa`,
  `nitrateLeachingKgHa`, `applyNutrientFlux`, `nutrientMassBalance`,
  `assertNutrientMassBalance`, `SOIL_NITROGEN_BASELINES`,
  `DENITRIFICATION_ONSET_WFPS`.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- `src/farmbench/engine/tile-drainage.ts` - `tileDrainageForSoilWater`,
  `dailyTileDrainageMm`, `effectiveDrainageCoefficientMmPerDay`.
- `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`,
  `#setDrainageOutlet`.
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`,
  `#wetSpringRetentionFromHistory`, `#ureaIncorporationEfficacy`.
- `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`;
  `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`.
- `src/farmbench/tools/registry/observability.ts` - `get_field_status`,
  `get_drainage_risk`, `get_nutrient_status`, `get_nitrogen_balance`.
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`,
  `observe.ts` - field N observation and `soil:wfps` alert.
- `lat.md/crops.md#Soil`, `lat.md/weather.md#Field weather`,
  `lat.md/land-water.md#Drainage`,
  `lat.md/nutrient-herd-detail.md#Timing and retention`,
  `lat.md/tool-domains.md#Schema fallbacks`.
