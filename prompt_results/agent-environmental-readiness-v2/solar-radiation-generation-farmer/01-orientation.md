# Stage 1 — Orientation

Question: does the agent see panel capacity, contract terms and daily solarMj?

## What works

- **source-verified** `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:424-558`)
  publishes the raw `diversified` collection (each `EnergySite` carries `fieldId`, `technology`,
  `acres`, `capitalCents`, `annualRevenueCents`, `capacityKw`, `performanceRatio`,
  `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`,
  `lastSettledConditionFactor`), plus a derived `energySiteStatus` row with condition,
  `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay` and
  `lastSettledYearIndex`.
- **source-verified** `energyWeather` in the same result shows today's regime-adjusted `solarMj` and
  `windMs`, the 365-day settlement horizon and `source: 'weatherForRunDay'`
  (`diversification.ts:463-475`).
- **source-verified** `energyEconomics` publishes per-technology capital, annual revenue, flat
  `paybackYears` and `navDeltaCentsPerAcre` (`diversification.ts:452-462`).
- **source-verified** `get_observation` publishes today's `solarMj` and `solarAnchorGapMj` in the
  weather view (`src/farmbench/engine/observe-views.ts:2280-2311`), and `get_weather_forecast`
  publishes up to seven days of point forecasts with `solarMj` p10/p50/p90 bands
  (`src/farmbench/tools/registry/observe.ts:496-623`).
- **source-verified** `get_power_status` publishes the power seam, the export quote/tariff, the grid
  export share and the settlement day (`src/farmbench/tools/registry/operations.ts:973-1044`).
- **source-verified** `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`,
  `settle_power_export` are registered (`diversification.ts:187-321`); the convert and retire tools
  carry hand-written schemas (`acres` at line 209), settle/export take no arguments.

## Gaps

- The contract is a flat per-acre number (`annualRevenueCents`): there is no tariff, buyer, term or
  expiry on `EnergySite`, and nothing lets the agent compare offers (there is only one).
- Capacity is `Math.round(acres × 12 kW)` with a fixed 0.8 performance ratio; no panel count, tilt,
  degradation or per-site expected yield is published.
- The status shows today's solar but no season-to-date solar or projected settlement revenue, so the
  agent cannot track progress toward the day-365 settlement (see N8 in
  [findings-and-fixes.md](findings-and-fixes.md)).
- Per-site payback from metered output is absent even though the engine supports it (F2).
- `energyWeather.solarMjToday` collapses an unresolved weather read to `0`, indistinguishable from
  night (N7).

## Fix

- `src/farmbench/engine/diversified-enterprises.ts#EnergySite`: add `contractEndYearIndex` and
  `tariffCentsPerKwh`, and surface them in `energySiteStatus`.
- `diversification.ts:476-504`: call `energyPaybackYears(site.technology, site, condition)` and add
  `paybackBasis`, `lastSettledKwhGenerated`, `lastSettledSolarMjTotal` and `seasonToDateSolarMj`.
- `convertFieldToEnergy`: record the source of `capacityKw`/`performanceRatio` (catalog vs
  provisional) beside the values.
