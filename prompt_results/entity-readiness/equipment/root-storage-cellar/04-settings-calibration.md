# Stage 4 — Settings and calibration

**Verdict: Partially functional**

## Claim under test

Cure temperature, hold temperature, humidity and ventilation are persisted settings read at Night; the 13–16 °C cure band, 4–10 °C / 90–95 % RH hold band and the 10–14 d / 7–14 d timers come from configuration; a drifted setting is visible and correctable; a caller cannot submit a setting the state then pretends was maintained.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed (set) | `store_root_crop` accepts `temperatureC`, `relativeHumidityPct`, `ventilationOn`; `configure_root_store` accepts `temperatureC`/`holdingTempC`, `relativeHumidityPct`/`humidityPct`, `ventilationOn` (`storage.ts#store_root_crop:2807–2822`, `#configure_root_store:3272–3315`). | source-verified |
| Reachable | `configure_root_store` validates physical ranges (−30…50 °C, 0–100 % RH), requires a root handling profile, and returns a `ROOT_STORAGE_SETTING_OUT_OF_BAND` medium alert when readings fall outside the catalog band or ventilation is off (`storage.ts:3282–3363`). | source-verified |
| Executed (catalog truth) | Potato `safe_storage_temperature_c = 4–10`, `safe_storage_relative_humidity_pct = 90–95` are persisted in `catalog/data/grain-handling.json` and read by `configure_root_store` via `profile.safe_storage_temperature_c` / `safe_storage_relative_humidity_pct`. Sugar-beet profile has `null` safe temperature/RH (clamp-based, not cellar-band). | source-verified |
| Effective | Stored `holdingTempC` / `holdingRhPct` / `ventilationOn` are consumed by `rootCellarConditionMultiplier` and `ventilationFactor = 1.5` when off (`crop-quality.ts#advanceStoredCropQuality:1474–1497`); `buildObservation` republishes the same fields (`observe-views-slices.ts:210–222`). | source-verified |
| Recoverable | A drifted setting can be corrected by `configure_root_store`; the out-of-band alert plus `enablingTool: sell_spot` gives a next step. | source-verified |

## Defects

- **RC-CURE-TIMERS (Medium):** only the **hold** band (4–10 °C / 90–95 % RH) is a persisted catalog setting. The 13–16 °C cure band is absent from `grain-handling.json` (the potato profile's `handling_notes` says 10–15 °C), and no cure timer is persisted — `rootHoldingDays` collapses catalog holding hours to one 10–30 d number and `advanceStoredCropQuality`/`rootHoldingWindowStatus` do plain elapsed-day arithmetic. A completed "cure" therefore does not depend on 10–14 d of 13–16 °C exposure.
- **RC-SCHEMA-CLAMP (Medium):** the dispatcher validation schema (`registry.ts#VALIDATION_ARG_KEYS`) does not admit `clampCondition`, `clampHoldDays`, `frostProtection`, `holdingTempC` or `holdingRhPct`; the provider-visible schema for `store_root_crop` omits `temperatureC`, and `configure_root_store` has no per-tool key entry in `input-schema-fallbacks.json`, so its generated closed schema exposes generic `airTemperatureC`/`relativeHumidityPct` that the handler does not read (it reads `temperatureC`/`holdingTempC`). An agent following the published schema cannot explicitly set the 10–30 d clamp hold, report an observed warm/wet/frozen clamp, or reliably correct a drifted temperature.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `configure_root_store` | setting correction + out-of-band alert | source-verified |
| `grain-handling.json` potato/sugar-beet profiles | persisted hold band; no cure band | source-verified |
| `rootHoldingDays` | single catalog-derived window, not 10–14 d cure | source-verified |
| `VALIDATION_ARG_KEYS` / `fallbackArgKeysFor` | closed schema omits clamp/settings keys | source-verified |
| `rootCellarConditionMultiplier` | Night consumption of readings | source-verified |

Back to the [pack index](README.md).
