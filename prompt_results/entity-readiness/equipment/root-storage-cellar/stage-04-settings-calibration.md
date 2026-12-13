# Stage 4 - Settings and calibration

Verdict: **Partially functional** (source-verified). Finding **RC-05** (High); RC-03 also applies.

## Claim under test

Cure temperature, hold temperature, humidity and ventilation are settings, not descriptions. The 13-16 C cure band, 4-10 C / 90-95% RH hold band and the 10-14 / 7-14 day timers are read from persisted configuration and consumed at tick/Night, so a wrong setting visibly changes decay; the agent can see and correct drift; a caller cannot submit a setting that the state then pretends was maintained.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition record | `store_root_crop` accepts optional `temperatureC`/`relativeHumidityPct`, validates physical range and persists `holdingTempC`/`holdingRhPct`/`ventilationOn` on `storageQuality` (storage.ts 2910-2990) | source-verified |
| Correction tool | `configure_root_store` (storage.ts 3201-3350) rewrites holding temp/RH/ventilation; validates physical range; compares to catalog `safe_storage_temperature_c` / `safe_storage_relative_humidity_pct`; returns `withinCatalogBand` and a `ROOT_STORAGE_SETTING_OUT_OF_BAND` alert but **still persists** the value | source-verified |
| Consumption | `advanceStoredCropQuality` reads `holdingTempC`/`holdingRhPct`/`ventilationOn` at Night (crop-quality.ts 1430-1470) | source-verified |
| Aeration/storage air | `storageAirForDay` ignores caller air overrides and uses seeded weather (storage-logistics.ts 300-330) - a good pattern that the root holding readings do not share | source-verified |
| Observability | settings are published on the lot (`observe.ts` 1600-1620) and in the configure response | source-verified |

## RC-05 (High): caller-reported cellar temperature and humidity become the decay authority

Both `store_root_crop` and `configure_root_store` persist agent-supplied temperature/RH as the cellar's actual conditions, and the Night decay path prices from them. There is no microclimate model tying a root store's temperature to weather, ventilation hours, insulation, condition or any other state, and the out-of-band check is advisory only - the value is stored either way. An agent can always submit 7 C / 92% and receive the minimum cellar multiplier (`rootCellarConditionMultiplier` returns 1 at that band), regardless of season or structure. This is caller-controlled economics on the core decay path.

Fix: derive the holding temperature/humidity from state (seeded weather + ventilation run hours + structure condition), or at minimum refuse an out-of-band reading instead of persisting it, and record provenance. Positive regression: a 25 C unventilated cellar in July decays faster than a 7 C ventilated one; a caller claim of 7 C is echoed as ignored. Negative: a genuinely cold, ventilated store still gets the low multiplier.

## Notes

- `configure_root_store` is honest that readings come from the agent, but that honesty does not make the setting state-derived.
- RC-03 (no staged cure phase) compounds this: the warm cure band cannot be distinguished from a warm-storage mistake.
