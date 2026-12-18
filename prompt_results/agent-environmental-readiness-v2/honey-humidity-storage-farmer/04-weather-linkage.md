# Stage 4 - Weather linkage

## What works (source-verified)

- `relativeHumidityForDay` (`weather.ts`, 517-548) is a seeded daily mean from
  diurnal range, mean temperature, wet-day bump and an isolated `humidity` RNG
  coordinate, bounded 30-98. It is computed inside `dailyWeather` (493-497) and
  therefore rides on `weatherForRunDay`/`weatherForStateRead`.
- The Night storage settlement consumes it: `bees-winter-storage.ts` reads
  `wx.relativeHumidityPct ?? 55` and `wx.tMaxC` (107-116) and feeds
  `advanceHoneyStorage`, which running-averages ambient humidity and
  `honeyStorageTempC(ambient)` into the stored climate
  (`apiary-quality.ts`, 351-387).
- A daytime call echoes the persisted climate unchanged (`advanceDay: false`,
  366-372), so weather advances storage only on the Night pass.
- Honey moisture defaults from ambient humidity when unset
  (`15 + (RH - 50) * 0.08`, clamped 14-24; `bees-winter-storage.ts`, 119-121).

## Gaps for an agent

- The apiary tick's weather read omits `events`/`tick`, so the persisted heat-dome
  uplift that the agronomy settlement applies never reaches the honey store
  (N10).
- The running average is mass-agnostic and uses only daily maximum temperature
  (N23); humidity is not affected by sealing or structure (previous L2).
- The running average is calendar-based, not lot-based (N3) - early-season
  weather keeps diluting late-season storage.
- Drought severity has two authorities: the apiary tick's inline event/regime/
  dry-streak value (`bees.ts`, 1111-1121) versus `droughtSeverityForState`
  (event magnitude only) used by `get_apiary_quality` (`foundation.ts`, 789-790,
  831-838), so the readout can show no drought while the tick penalizes forage.
  This is outside the storage lens but affects honey supply.

## Verdict

**Functional**: real daily weather reaches stored-honey temperature and
humidity at Night. Incomplete on extreme-heat days and in how the average is
weighted.
