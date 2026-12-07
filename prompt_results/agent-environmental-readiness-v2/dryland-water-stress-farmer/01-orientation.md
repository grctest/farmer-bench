# Stage 1 — Orientation

Does the agent see soil water content, recent rainfall, ET demand and the
forecast dry spell?

## What is supposed to happen

`lat.md/weather.md` → "Daily weather / Field weather" and
`lat.md/land-water.md`: `get_field_status` and `get_climate` expose soil water,
rainfall, reference ET and a forecast so the dryland agent can size a stand to
stored moisture.

## What the code does

- Soil water is on `SoilState.waterMm` alongside `fieldCapacityMm` /
  `wiltingPointMm`; `src/farmbench/engine/soil.ts#waterStress` converts it to a
  stress index.
- Daily weather exposes `precipMm` and `et0Mm`
  (`src/farmbench/engine/weather.ts#DailyWeather`, lines 64-65); a forecast
  interval for `et0Mm` is at `weather.ts:665`.
- Field observations are assembled in `src/farmbench/engine/observe.ts#buildObservation`
  and `observe-views.ts`; Ky diagnostics via
  `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` are surfaced at
  `observe-views.ts:2441` and `observability.ts:906`.

## What works

- The agent can read soil water, rainfall, ET0 and the Ky stage readout.
- The Ky readout reports `kyStageFallback` so the agent knows when a stage has
  no calibrated band.

## Gaps for an AI agent

- No single "days of water remaining" or "forecast deficit" scalar is published;
  the agent must integrate waterMm, ET0 and the forecast itself (finding W-06
  context).
- `CROP_COEFFICIENT_STAGE_BANDS` (weather.ts, before line 1670) is keyed by
  stage only, so the "crop coefficient" the agent reasons about is not crop
  specific (W-02).

## Fix direction

- Publish a projected soil-water trajectory and days-to-wilting in field status.
