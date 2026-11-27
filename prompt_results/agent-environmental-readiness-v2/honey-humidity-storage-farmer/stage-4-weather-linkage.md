# Stage 4 — Weather linkage (honey-humidity-storage)

**Intent.** Verify whether `relativeHumidityForDay` ever reaches `dryStorageSuitability`/`honeyGrade`, or whether weather has no effect on stored honey.

**Source-verified chain (gap closed).** `weather.ts#relativeHumidityForDay:413` computes RH from tMin/tMax/precip and is applied by `#applyClimateRegime:1176-1183` and `#applyClimateRegimeState:1567-1574`; `weatherForRunDay:1586` returns the daily record. `bees.ts:865-870` passes `wx` to `bees-winter-storage.ts#settleApiaryWinterAndStorage`, which reads `wx.relativeHumidityPct ?? 55` and `wx.tMaxC` (`:107, 113`) into `#advanceHoneyStorage` (`apiary-quality.ts:270`), then feeds the rolled `storageTempC/HumidityPct/Days` and honey moisture `15+(ambientHumidity-50)*0.08` (clamped 14–24) into `#apiaryStorageQuality` (`:118-130`). Bees persists the result (`bees.ts:1329-1336`) and harvest reads it (`registry-apiary-harvest.ts:216-253`).

**Runtime probe.** `relativeHumidityForDay` was not directly probed (needs a seeded weather record), but `dryStorageSuitability`/`apiaryStorageQuality` were: humid vs cool storage differ by two full grades. The weather→storage wiring is source-verified end to end.

**Caveat.** `manageBeesStorage` can overwrite the accumulated fields (stage 3); weather remains authoritative only until that tool is called. **Verdict:** the older "weather has no effect on stored honey" claim is stale and resolved in current source.
