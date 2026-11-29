# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#get_field_status`; `observability.ts#get_storage_status`; `inputs.ts#get_inventory`; `observe.ts#get_weather_forecast` | one entry each, `*` | source-verified |
| Reachable | `registry.ts#availableToolsForState` | field/lot keys admitted | source-verified |
| Executed | `dispatcher.ts:1291` → handlers | read-only | source-verified |
| Effective | `drying.ts#safeStorageMoisture`; `storage-logistics.ts#storageAirForDay` | thresholds distinguishable | source-verified |
| Observable | `observe.ts#buildObservation`; `observe-views.ts` | wet-holding clocks visible | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Read tools disclose predicted harvest moisture/work windows, lot risk/equilibrium moisture, inventory and weather. No finding.
