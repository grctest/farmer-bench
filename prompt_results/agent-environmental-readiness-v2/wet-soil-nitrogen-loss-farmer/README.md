# Wet-soil nitrogen loss farmer - agentic readiness audit

Narrow environmental lens: saturated warm soils mineralize, denitrify and
leach nitrate, so rainfall-driven nitrogen loss rewrites the fertility budget.
Source-only audit: no app, dispatcher probe, model provider or test suite was
run. Runtime claims are marked `not re-probed`.

## Verdict

**Partially ready.** Mineralization, denitrification, leaching and tile drainage
are real pool mutations and the mass-balance assertion is called inside
`updateSoilWithFlux` (`source-verified`). But the daily process rates are
applied on every quarter-day tick, tile drainage is called without the
quarter-day hours, and wet-spring retention is driven by a caller-supplied
precipitation number whose warning is dropped at booking.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Soil N pool orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 Weather-driven mineralization | [02-mineralization.md](02-mineralization.md) | over-scaled |
| 3 Wet-spring denitrification and leaching | [03-denitrification-leaching.md](03-denitrification-leaching.md) | partial |
| 4 Drainage interaction | [04-drainage.md](04-drainage.md) | over-drained |
| 5 Mass-balance reconciliation | [05-mass-balance.md](05-mass-balance.md) | partially reconcilable |
| 6 Yield and profit | [06-yield-profit.md](06-yield-profit.md) | inconclusive |

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- `source-verified` - read directly in the cited `src/` symbol chain.
- `committed-artifact` - from a committed document or reference result.
- `historical` - design-doc intent, not re-checked at runtime.
- `not re-probed` - runtime behavior this source-only audit cannot claim.

## Key sources

- `lat.md/crops.md` (Soil; Nutrients and fertilizer)
- `lat.md/nutrient-herd-detail.md` (Timing and retention)
- `lat.md/land-water.md` (Drainage)
- `lat.md/weather.md` (Daily weather; Field weather and soil settlement)
- `src/farmbench/engine/soil.ts` (`SOIL_NITROGEN_BASELINES`,
  `updateSoilWithFlux`, `dailyNitrogenMineralizationKgHa`,
  `dailyDenitrificationLossKgHa`, `nitrateLeachingKgHa`,
  `nutrientMassBalance`, `assertNutrientMassBalance`)
- `src/farmbench/engine/agronomy-field-weather.ts`
  (`settleFieldWeatherAndSoil`)
- `src/farmbench/engine/nutrient-timing.ts` (`wetSpringRetention`,
  `wetSpringRetentionFromHistory`)
- `src/farmbench/engine/fertilizer.ts` (`nitrogenRetentionForApplication`,
  `fertilizerNutrientApplication`)
- `src/farmbench/engine/crop-operations.ts` (`applyFertilizerWorkOrder`,
  `nitrogenRetentionEfficacyForOrder`)
- `src/farmbench/engine/tile-drainage.ts` (`dailyTileDrainageMm`,
  `tileDrainageForSoilWater`)
- `src/farmbench/tools/registry-work-orders.ts` (fall-N order creation)
- `src/farmbench/tools/work-order-planning.ts` (`fallNitrogenOrderCheck`)
- `src/farmbench/tools/registry/observability.ts` (`get_nutrient_status`,
  `get_nitrogen_balance`)
