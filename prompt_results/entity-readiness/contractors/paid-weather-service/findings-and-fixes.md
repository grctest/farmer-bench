# Findings and fixes - `paid_weather_service`

## WX-A1 - The paid service and the free bulletin differ by only 0.04 accuracy and 3 days of lag (Low)

- Evidence: `paid_weather_service` 0.82/0d (`src/farmbench/engine/info-network.ts:123-131`) vs `extension_bulletin` 0.78/3d (`:62-70`).
- Fix: Publish the lag difference in the offer so the fee is an explicit trade for latency.
- Positive regression: The offer states accuracy and lag for both sources.
- Negative regression: A subscriber can still use the free bulletin.
