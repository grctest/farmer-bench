# Stage 4 - Weather linkage: does daily weather drive storage?

Verdict: **WORKS in the nightly settlement; BYPASSED through the storage tool.**

## The chain (source-verified)

1. `createApiarySystem` resolves the day's weather with `weatherForRunDay`
   (`bees.ts` 1081-1087), which carries `relativeHumidityPct` from
   `relativeHumidityForDay` (`weather.ts` 472-503; humidity falls with
   diurnal range and heat, rises with rain, clamped 30-98).
2. That weather object is passed to `settleApiaryWinterAndStorage`
   (`bees.ts` 1487-1507).
3. The settlement calls `advanceHoneyStorage` with
   `ambientHumidityPct = wx.relativeHumidityPct ?? 55` and
   `ambientTempC = wx.tMaxC` (`bees-winter-storage.ts` 107-115), which rolls a
   day-weighted average storage temperature/humidity/days
   (`apiary-quality.ts` 309-336).
4. `apiaryStorageQuality` grades from those persisted values
   (`bees-winter-storage.ts` 123-130) and the result is written back
   (`bees.ts` 1534-1541).

Honey moisture is also weather-derived on first derivation:
`max(14, min(24, 15 + (ambientHumidity - 50) * 0.08))`
(`bees-winter-storage.ts` 118-120).

So the prompt's "check the gap explicitly" has a clear answer: yes,
`relativeHumidityForDay` reaches storage grading through the nightly tick - but
only until a value is latched, and the `storage` tool can overwrite the whole
climate with caller arguments.

## What is broken for an agent

- The storage tool's caller values (`registry-livestock-bees-storage.ts`
  33-39) replace the persisted weather-derived climate and immediately regrade
  lots (F35-01).
- `honeyMoisturePct` and `honeyFloralPurityPct` are latched on the first tick
  (`bees-winter-storage.ts` 118-122; written back at `bees.ts` 1537-1538), so
  later humidity changes no longer reach moisture.
- The per-day averaging divides by `days`, which keeps growing, so a late-season
  improvement is diluted by the whole year's history (F35-03).

## Fix

- Keep the nightly weather-derived values authoritative and treat tool climate
  as an advisory quote (F35-01).
- Re-derive moisture from the current humidity average rather than latching
  (F35-03).
