# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `get_storage_status`, `get_inventory`, `get_weather_forecast` registered |
| Reachable | Pass - phase `*` reads |
| Executed | Pass (source) |
| Effective | Pass (source) - moisture, humidity and wet clocks project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Storage status publishes grain temperature with a provisional label | `src/farmbench/tools/registry/observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`; `lat.md/crop-operations.md#Hauling and storage` | SV |
| Predicted harvest moisture is a read-only helper | `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` | SV |
| Weather forecast bands are published | `src/farmbench/engine/observe-alerts.ts#publishedForecastBand`, `#FORECAST_UNCERTAINTY_LABEL` | SV |
| Inventory read exposes lot moisture/quantity | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Handler mutation: none.
- Night: none.
- Persisted state: lots, storage structures, weather.
- Observation: field/storage/inventory slices.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids rejected.

## Notes

The readout distinguishes measured grain temperature from a provisional assumption (never the day's air temperature).
