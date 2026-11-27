# Stage 4 — Weather linkage (honey-humidity-storage)

**Status: working — previously flagged gap is now closed.** Daily weather genuinely drives storage temperature and humidity.

## Design intent

Prompt §4 required checking explicitly whether `relativeHumidityForDay` ever reaches `dryStorageSuitability`/`honeyGrade` or whether weather has no effect on stored honey.

## What works

- `weather.ts#relativeHumidityForDay:413-440` is computed in `dailyWeather` (`:389-393`) and recomputed after regime application (`:1058,1449`); `weatherForRunDay` is resolved in the apiary tick (`bees.ts:724-729`).
- `settleApiaryWinterAndStorage` passes `ambientHumidityPct: wx.relativeHumidityPct ?? 55` and `ambientTempC: wx.tMaxC` into `advanceHoneyStorage` (`src/farmbench/engine/bees-winter-storage.ts:101-109`).
- `honeyStorageTempC` maps ambient to an insulated store (`apiary-quality.ts:264-267`); `advanceHoneyStorage` rolls a running average of ambient humidity/temperature into stored conditions (`:270-296`).
- `honeyMoisturePct` defaults from ambient humidity (`bees-winter-storage.ts:112-114`), so humidity also influences intrinsic grade. All of this is computed **before** `apiaryStorageQuality` (`:117-124`).

## What is broken / missing

- The running average divides by `days`, which currently counts ticks (see stage 3), so the weather averaging window is ~¼ of the intended calendar duration.
- `manageBeesStorage` uses `honeyEntry?.storageTempC ?? 20` etc. defaults; if called before any tick writes state, caller defaults (20 °C/55%/180 days) override weather and can be written back as if weather-derived.

## How to fix

Fix the day counter, and have `manageBeesStorage` resolve missing values from `weatherForRunDay` rather than static defaults.
