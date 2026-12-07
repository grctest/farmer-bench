# Verification - 17 humidity-leaf-wetness-disease

## Fixed evidence setup

- Seed: 1 (prompt example)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorised; no bash used)

## What was verified (source-verified)

- Humidity generation and neutral fallback: `weather.ts:467-498`, `:94`,
  `:443-447`; validation `:500-509`.
- Leaf wetness: `pests.ts:777-802`; call site `crop-zones.ts:1617-1626`.
- Infection pressure: `pests.ts:869-902`; settlement inputs
  `crop-zones.ts:1629-1658`; harvest use
  `crop-completion-harvest.ts:948-979`.
- Profile authority and settlement factor: `agronomy.ts:1593-1674`.
- Advisory/alert surfaces: `field-work-advisory.ts:145-275`,
  `observe-alerts.ts:1879-1944`, `pests.ts:634-699`.
- Greenhouse helpers: `greenhouse-climate.ts:214-289`; observation
  `observe-views.ts:2311`; settlement `agronomy.ts:1662-1669`.
- Spray effects on infection: `crop-zones.ts:1639-1658`.
- Schema fallback bridge: `tools/input-schema-fallbacks.ts:15-22`.

## What could not be verified

- The generated fallback JSON (`input-schema-fallbacks.json`) could not be
  searched: grep rejects individual records over the 64 KiB record limit.
  Per-tool `humidityPct` argument acceptance is therefore unconfirmed.
- The realized yield/NAV reward for wetness-aware control (needs a seeded
  dispatcher run).

## Queries used (grep tool, not rg CLI)

- `relativeHumidityForDay|NEUTRAL_RELATIVE_HUMIDITY_PCT`
- `diseaseInfectionPressure|leafWetnessHours|pestAdvisoryPressure|pestForecastAlerts|pestObservationAlerts`
- `greenhouseDiseaseFactor`
- `fieldPestQuality|pestPressureComponents`
- `economicThreshold`
- `relativeHumidityPct|humidityPct` (scoped to `engine/agronomy.ts`)

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
