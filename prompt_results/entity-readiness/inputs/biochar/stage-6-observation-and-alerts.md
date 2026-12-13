# Stage 6: Observation and alerts

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Status tool | `get_amendment_status` returns records, uptake factor, water factor and N credit, phase `*`, read-only (`src/farmbench/tools/registry/soil-amendments.ts:82-117`). | source-verified |
| Alerts | `amendmentAlerts` emits over-application and 30-day expiry alerts with an enabling tool (`src/farmbench/engine/soil-amendments.ts:378-430`), projected through `src/farmbench/engine/observe-views.ts:388`. | source-verified |
| Inventory | `get_inventory` and `pendingInputs` disclose stock and undelivered orders (`lat.md/tools.md#Observations`). | source-verified |
| Ignored args echoed | Unmodelled declared args are returned in `ignoredArgs` (`src/farmbench/tools/registry/soil-amendments.ts:16-39, 56-76, 95-113`). | source-verified |
| Enabling hints | Hints are validated against the provider-visible registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`). | source-verified |

## Trace

- Public reads: `get_amendment_status`, `get_inventory`, `get_observation`.
- Producers: status handler (`src/farmbench/tools/registry/soil-amendments.ts:92-114`); `amendmentAlerts` via observe views.
- Persisted source: `field.amendments`, inventory lots.
- Observation basis: projected numbers carry `ObservationBasis`; advisory slices are excluded from settlement (`lat.md/tools.md#Observations`).

## Findings

None at this stage. The 730-day record's expiry is disclosed 30 days ahead with an actionable hint.

## Stage verdict

**Pass.**
