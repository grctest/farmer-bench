# Stage 6: Observation and alerts

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Inventory | `get_inventory` is a paged read of persisted lots; undelivered orders show in `pendingInputs` (`lat.md/tools.md#Observations`). | source-verified |
| Soil pools | Field status publishes soil P/K and nutrient rows (`src/farmbench/engine/observe-views.ts:2829-2833` region). | source-verified |
| Runoff readout | `get_field_status` computes `runoffPKgHa`/`runoffKKgHa` directly at `src/farmbench/engine/observe-views.ts:2997-3006`; `get_nutrient_status` computes it through `runoffForField` at `src/farmbench/tools/registry/observability.ts:2538-2555`. | source-verified |
| Alert | `nutrient:status:<field>` fires when erosion > 0 or soil P > 12 or K > 90 kg/ha and names `get_nutrient_status` (`src/farmbench/engine/observe-alerts.ts:1183-1192`). | source-verified |
| Enabling tools | Alert hints are validated against the provider-visible registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`). | source-verified |
| Rate/window | The order result publishes `effectiveRateLbPerAcre` and `rateSource` (`src/farmbench/tools/registry-work-orders.ts:1743-1746`); P/K have no crop window to disclose. | source-verified |

## Trace

- Public reads: `get_observation`, `get_inventory`, `get_field_status`, `get_nutrient_status`, `get_fertilizer_applications`.
- Producers: `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`), `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`), nutrient views (`src/farmbench/engine/observe-views.ts`).
- Persisted source: soil pools, stand uptake, inventory, work orders.
- Observation basis: projected numbers carry `ObservationBasis`; advisory slices are excluded from settlement (`lat.md/tools.md#Observations`).

## Findings

- **PK-2 (Low):** field-status runoff bypasses the managed-field gate that settlement applies. `observe-views.ts:2997-3006` calls `phosphorusPotassiumRunoffKgHa` directly, while settlement uses `runoffForField`, which returns zero for an unmanaged field (`src/farmbench/engine/soil.ts:1392-1397`; `src/farmbench/engine/agronomy-field-weather.ts:157-160, 357-367`). On a bare opening field the readout can show a positive loss that never reaches the soil. The `get_nutrient_status` read (`src/farmbench/tools/registry/observability.ts:2538-2555`) uses the gated helper, so the two readouts can disagree.
- **PK-6 (Low):** the alert is a crude pool-threshold advisory. It never consumes the computed runoff or a Liebig sufficiency projection (`src/farmbench/engine/observe-alerts.ts:1183-1192`), so an agent must poll status to notice actual loss or deficiency.

## Stage verdict

**Partial.** Pools, runoff and history are disclosed, but two readouts disagree and the alert does not project loss or deficiency.
