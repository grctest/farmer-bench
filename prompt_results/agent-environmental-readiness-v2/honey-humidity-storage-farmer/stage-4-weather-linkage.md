# Stage 4 — Weather linkage (honey-humidity-storage farmer)

**Purpose.** Does `relativeHumidityForDay` reach storage, or are temp/humidity caller defaults only?

## What works

The explicit gap check in the prompt **no longer reproduces**. Chain (all `source-verified`):
1. `relativeHumidityForDay(seed, day, {tMinC,tMaxC,precipMm})` computes bounded daily humidity (`weather.ts:416-447`) and `dailyWeather` stores it (`:392`).
2. `weatherForRunDay` applies the climate regime and recomputes humidity with the seed (`weather.ts:1611-1648`; `applyClimateRegimeState:1592-1597`).
3. `createApiarySystem` calls `weatherForRunDay` each tick and passes `wx` into `settleApiaryWinterAndStorage` (`bees.ts:870-875,1287-1307`).
4. `settleApiaryWinterAndStorage` reads `wx.relativeHumidityPct ?? 55` and `wx.tMaxC`, calls `advanceHoneyStorage` (`bees-winter-storage.ts:107-117`), and derives honey moisture from ambient humidity (`:118-120`).
5. `advanceHoneyStorage` rolls a running average of temp/humidity/days (`apiary-quality.ts:269-296`); `honeyStorageTempC` maps ambient to store temp (`:264-267`).
6. `apiaryStorageQuality` → `dryStorageSuitability`/`honeyGrade` scores the lot (`bees-winter-storage.ts:123-130`; `apiary-quality.ts:299-352,206-261`), and the grade is persisted (`bees.ts:1334-1341`).

`lat.md/weather.md#Daily weather` and `lat.md/livestock.md#Apiary#Winter ration and honey storage` document this seam.

## What is broken / missing

Only F35-02: the explicit `manage_bees action=storage` call can temporarily overwrite the weather-derived rolling climate (stage 3). The passive simulation path is fully wired.

## How to fix

See F35-02 — keep weather-derived values authoritative and scope caller overrides to a chosen colony.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Weather reaches stored honey via nightly settlement. Works. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
