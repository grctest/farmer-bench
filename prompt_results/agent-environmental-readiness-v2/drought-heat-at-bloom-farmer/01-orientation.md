# Stage 1 - Orientation: regime, drought state, heat forecasts

Verdict: **PARTIAL**. The regime and drought severity are readable, heat risk is
visible only on the crop side, and nothing on the apiary read warns of heat.

## What works

- `get_climate` (`advanced-systems.ts` 2696-2730) returns the active regime,
  bounded history, last update and the catalog definition, and is marked
  read-only. `weatherForStateRead` applies the persisted regime to daily
  weather (`weather.ts` 1995-2015).
- `get_apiary_quality` (`foundation.ts` 757-870) reports `forageIndex` computed
  with `droughtSeverity` when `droughtActiveForState` is true
  (`foundation.ts` 800-807), plus `varroaSeasonFactor` from weather.
- The observation apiary block publishes `forageIndex` with drought severity
  (`observe-views.ts` 3693-3695, 3800-3810).
- Field status publishes `floweringHotDays` and `predictedFloweringDay`
  (`observe-views.ts` 3256-3261), and a `crop:flowering_heat` alert fires at
  two hot flowering days with `get_field_status` as enabling tool
  (`observe-alerts.ts` 1263-1271).
- `get_field_status` weather outlook carries the forecast band from
  `publishedForecastBand` (documented in `lat.md/weather.md#Forecasts`).

## What is broken for an agent

1. There is no apiary-side heat alert or heat forecast: `apiaryAlerts`
   (`bees.ts` 854-978) covers bloom, water, health, mite, smoke, siting,
   queen, feed, withdrawal, dearth and split, but not heat. The agent must
   infer heat risk from the crop alert or the raw forecast.
2. The drought severity the apiary tick uses is not the one the readouts use:
   the tick derives its own ladder (event 0.8, regime 0.6, dry streak)
   (`bees.ts` 1125-1135), while reads use
   `droughtSeverityForState` (`water-rights.ts` 310-319), which returns 0
   without a drought event even in a drought regime. A dry-streak drought is
   therefore live in settlement but invisible in the quality read.
3. `get_climate` is read-only; there is no tool to select a regime (see stage
   2).

## Fix

- Publish one `droughtSeverityForState`-style value into the apiary tick and
  all reads (F34-02), and add a bee heat alert fed by the same forecast the
  crop alert uses.
