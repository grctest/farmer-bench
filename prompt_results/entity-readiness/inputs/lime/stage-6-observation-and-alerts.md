# Stage 6: Observation and alerts

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Inventory | `get_inventory` paged read; undelivered lime shows in `pendingInputs` (`lat.md/tools.md#Observations`). | source-verified |
| pH and sufficiency | `get_nutrient_status` returns pH, lime status, sufficiency rows and band (`src/farmbench/tools/registry/observability.ts:2558-2647`). | source-verified |
| Field status | Lime status, spreader id and staleness are projected (`src/farmbench/engine/observe-views.ts:2589-2593, 3029-3032, 2578-2616`). | source-verified |
| Harvest explain | `soil-grading` limiter reports the drag and its producing helper (`src/farmbench/engine/observe-views.ts:2610-2616`). | source-verified |
| Alert | The generic `nutrient:status` alert fires on erosion or P > 12 / K > 90 kg/ha (`src/farmbench/engine/observe-alerts.ts:1183-1192`); no alert keys off low pH or stale lime, though `limeStale` is computed in the decision projection (`:3220-3235, 3295`). | source-verified |
| Enabling hints | Alert hints are validated against the provider-visible registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`). | source-verified |

## Trace

- Public reads: `get_observation`, `get_inventory`, `get_field_status`, `get_nutrient_status`.
- Producers: `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:3216`), nutrient status handler (`src/farmbench/tools/registry/observability.ts:2571`), grading limiter (`src/farmbench/engine/observe-views.ts:2578-2616`).
- Persisted source: `field.lime`, soil pH, inventory.
- Observation basis: projected numbers carry `ObservationBasis`; advisory slices are excluded from settlement (`lat.md/tools.md#Observations`).

## Findings

- **L-5 (Low):** no pH or lime alert. A strongly acid or stale-limed field raises no alert naming `apply_lime`/`get_soil_status`; the staleness flag lives only inside the field decision projection and the harvest explain block (`src/farmbench/engine/observe-alerts.ts:1183-1192, 3220-3235`). The agent must poll status to discover it.

## Stage verdict

**Partial.** pH, lime status, staleness and grading drag are disclosed, but no alert surfaces a lime need.
