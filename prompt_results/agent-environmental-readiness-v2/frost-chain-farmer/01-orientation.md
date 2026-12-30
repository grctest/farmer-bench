# 01 — Orientation

## Scope

`get_field_status`, `get_climate`, forecasts; does the agent see frost-tender
crops, stage, and forecast night lows?

## What works

- `get_weather_forecast` returns 7-day targeted `tMinC` with p10/p50/p90 bands
  and a horizon label (`tests/...`-free probe P1, `runtime-probed`). On seed 1
  day 1 it already shows `tMinC` 2 on day 2 and -0.4 on day 3.
- `get_observation` publishes `weather.tMinC` for today (`weather.tMinC=-1.3`)
  and a per-field `weatherOutlook` with the forecast band and
  `enablingTool: 'get_weather_forecast'` (`observe-views.ts`, P1).
- `get_field_status` publishes `crop` (id + stage) and `frostDamagePct`
  (`registry/observability.ts:504`, P1).
- For a standing crop, `get_observation.fields[].frostHardinessC` is published
  from `frostHardinessForCrop(cropId)` (`observe-views.ts:5117`).
- `get_market_prices.basePricesCents` exposes the crop id list (19 commodity ids
  on seed 1), so crop discovery is reachable.

## What is broken or missing for an AI agent

1. **No weather in `get_field_status`.** The field status row has no
   `weatherOutlook` or `tMinC` (P1) — an agent that polls field status alone
   cannot see the forecast freeze. It must go to `get_weather_forecast` or
   `get_observation`.
2. **No per-crop hardiness before planting.** `get_crop_guide` for corn returns
   no `frostHardinessC` or tender flag (P1), and `FROST_CROP_HARDINESS_C` is not
   exposed by any read tool. The agent cannot reason about a crop's frost
   tolerance before it has a stand.
3. **No pre-frost arming alert.** The only frost alert fires after damage
   (`frostDamagePct >= 0.2`, `observe-alerts.ts:1598`, `enablingTool:
   get_field_microclimate`). `waterOpsAlerts` only warns for an unresolved arm
   whose target day has arrived (`water-operations.ts:1155`). Nothing prompts
   "forecast low -3 °C tonight — arm `manage_water_ops`".
4. **`get_climate` is empty in year 0.** `get_climate` returns
   `{ regime: null, history: [], definition: null }` on seed 1 (P1), so the
   climate-regime baseline behind winter frosts is invisible in the scored year.
5. **No frost-tender label.** `FROST_TENDER_CROPS` is a membership test, not a
   published field; the agent must infer tenderness from hardiness.

## What works vs docs

`lat.md/weather.md` "Forecasts" promises p10/p50/p90 bands and a single seeded
truth; `get_weather_forecast` + `weatherOutlook` deliver this.
`lat.md/land-water.md` "Irrigation hazards and frost" documents
`FROST_TENDER_CROPS` and the hardiness table. The table is not reachable from
any tool, so the documented gate is opaque from the agent's side.

## Verdict

**Partial.** Forecast night lows and crop stage are reachable; frost tolerance,
climate regime (year 0), and pre-emptive frost alerts are not.
