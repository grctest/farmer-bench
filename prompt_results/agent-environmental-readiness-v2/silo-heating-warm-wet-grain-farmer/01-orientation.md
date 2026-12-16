# Stage 1 — Orientation

Question: does the storage readout expose lot moisture, temperature, wet-holding hours and the heating flag before the Night pass?

## What works

- **source-verified** `get_storage_status` publishes moisture, recorded grain temperature or a labelled `provisional_assumption`, wet-holding hours and co-stored risk per lot; the storage slice in the observation lists heating-risk lots.
- **source-verified** `siloHeatingRiskLots(lots, grainTemperatureC)` returns the ids currently at risk, and `SILO_HEATING_EVENT_PROPOSAL` documents the same predicate for a future event.
- **source-verified** `siloHeatingAlerts` (or the storage alert projection) surfaces the risk with `manage_storage` as the enabling tool.

## Gaps

- The readout does not show the *distance* to the gate (e.g. moisture 14.8 vs 15) or the expected nightly bushel loss for each lot.
- Oilseed lots are identified only through `storageQuality.handlingClass === 'oilseed'`, which depends on the lot having that metadata.

## Fix

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`: add `heatingMargin` and `projectedNightLossBu` per lot, and derive the oilseed flag from `productId` when the handling class is absent.
