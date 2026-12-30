# 02 — Planting gate

## Scope

Does the frost-tender planting gate actually block or condition sowing, with the
crop list reachable?

## What works (`runtime-probed`)

- `frostPlantingGate` (`water-rights.ts:1322`) gates only crops whose id is in
  `FROST_TENDER_CROPS` (`water-rights.ts:1297`, the key set of
  `FROST_CROP_HARDINESS_C`). The threshold is the crop's hardiness value; a
  forecast at or below it requires an explicit override.
- `plant_field` on day 1 (seed 1, `tMinC=-1.8`, corn) returns `FROST_RISK` with
  `failedStandRisk: 0.65`, `requiresOverride: true`,
  `warnings: ['frost_gate:freeze_forecast_requires_explicit_override']` (P2).
- With `frostOverride: true` the gate passes and the next check (seed units) is
  reached (P2); the gate is therefore a real condition, not a notice.
- The override is consequential: `plantingFrostStandFails`
  (`work-order-planning.ts:363`) rolls a seeded stand-failure event against
  `failedStandRisk`; on completion `applyPlantCompletion` multiplies the
  population factor by `1 - failedStandRisk` when `frostStandFailed` is true
  (`crop-completion.ts:947-955`, `crop-zone-commit.ts:1188`).
- The structure buffer is added via `frostAdjustedForecastMinC` before the gate
  (`registry-work-order-planting.ts:194-205`), so a covered crop gets the
  `frostBufferC` lift.
- The crop list is reachable: `get_market_prices.basePricesCents` returns the
  crop ids (P1), and `get_crop_guide` accepts each crop id.

## What is broken or missing for an AI agent

1. **Soybean bypasses the gate entirely (FR-02).** `soybean` is absent from
   `FROST_CROP_HARDINESS_C`, so `FROST_TENDER_CROPS` excludes it. Probe P9:
   `frostPlantingGate({cropId:'soybean', forecastMinC:-3})` returns
   `{gated:false}`. A major tender row crop is planted into a freeze with no
   override and no failed-stand risk. (The kill gate still applies with the 0 °C
   default via `frostHardinessForCrop`.)
2. **Regional weather only (FR-04).** `plantingFrostAssessment` reads
   `dailyWeather(context.seed, state.clock.day).tMinC`
   (`registry-work-order-planting.ts:180`) rather than `weatherForField`, so a
   field frost pocket (up to -5.5 °C) is ignored. The structure buffer is added,
   but the field microclimate offset is not.
3. **No pre-plant hardiness visibility (FR-07).** `get_crop_guide` does not
   publish the crop's hardiness or tender status, so an agent choosing what to
   plant has to infer the gate from a refusal.
4. **The overridden plant can still die the same day (FR-01).** The planting
   override does not make the stand frost-safe for the rest of the day: the
   stand kill gate runs on every phase from the daily minimum (see
   [03-stand-kill.md](03-stand-kill.md)), so a stand emerging into a freezing day
   is killed after the override unless the day's minimum is above hardiness.

## Docs vs code

`lat.md/crops.md` "Planting timing and weather losses" says a forecast freeze
needs an explicit override. The code matches for every crop in the table.

## Verdict

**Partial.** The gate blocks, conditions and mutates state for 16 of 17 catalog
crops; `soybean` is ungated, the forecast is regional, and the resulting stand
can be killed the same morning.
