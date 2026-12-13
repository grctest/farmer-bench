# Stage 6 - Seasonal outcome

Do yield and marketing settlement reflect the realized water regime, not just
the forecast?

## What works

- Realized weather feeds the agronomy tick, not the forecast: soil water flux,
  ET deficit, waterlogging and crop quality read `localWeather` from
  `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
  `lat.md/weather.md#Field weather and soil settlement`). `source-verified`.
- Harvest settlement prices the accumulated quality history and the stand's
  population/yield terms (`lat.md/crops.md#Yield and harvest`;
  `src/farmbench/engine/crop-completion-harvest.ts`). `source-verified`.
- Marketing settlement is engine-authoritative and independent of caller
  price claims (`lat.md/crops.md#Engine-authoritative settlement`;
  `src/farmbench/engine/markets.ts#spotQuoteForLot`). `source-verified`.

## Gaps

- **The profit/environment lens for rainfall is a generic soil proxy.**
  `environmentalQualityBreakdown` prices soil N/P/K sufficiency, compaction,
  stone and neighbour standing (`src/farmbench/engine/scoring.ts:603-729`);
  it has no rainfall-regime, runoff or water-balance term. So the scoring
  surface cannot distinguish a well-managed rainfall year from a poorly
  managed one except through the soil pools that the regime happens to move.
  `source-verified`.
- The crop-yield effect of the regime is mediated by water stress and
  waterlogging only; there is no explicit "rainfall regime" yield factor or
  benchmark ledger for realized precipitation vs anchor. `source-verified`.

## Agent consequence

Realized rain does reach yield through soil water and stress, and lots settle
at engine quotes. But the scored outcome does not attribute anything to the
rainfall regime, so the agent's regime skill is only weakly rewarded.
