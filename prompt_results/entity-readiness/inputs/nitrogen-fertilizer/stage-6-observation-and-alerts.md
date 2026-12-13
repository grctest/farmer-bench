# Stage 6: Observation and alerts

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Inventory disclosed | `get_inventory` is a paged read of persisted lots (`src/farmbench/tools/registry/observe.ts#observeToolEntries`); undelivered orders appear as `pendingInputs` with due day (`lat.md/tools.md#Observations`). | source-verified |
| Soil/uptake disclosed | `get_field_status` publishes `soilNitrogenKgHa`, nitrate, ammonium, active organic N and the stand's uptake (`src/farmbench/engine/observe-views.ts:2429-2433, 2829-2833, 3297-3308`). | source-verified |
| Dedicated nutrient reads | `get_nutrient_status` (order in `observability`) and `get_nitrogen_balance` are registered and provider-visible (`src/farmbench/tools/registry/observability.ts:2578-2580, 2668-2670`). | source-verified |
| Application history | `get_fertilizer_applications` returns completed applications with year, day, field, product, rate and acres (`src/farmbench/tools/registry/observe.ts:646-651`). | source-verified |
| Alerts | `nutrient:status` fires on erosion or high P/K, not on N sufficiency (`src/farmbench/engine/observe-alerts.ts:1183-1192`); the WFPS waterlogging alert names `get_drainage_risk` (`:1154-1166`). | source-verified |
| Enabling tool integrity | Every alert hint is normalised against the provider-visible registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`). | source-verified |
| Hidden state | Lot expiry is not an engine field, so it cannot be hidden from the agent by omission; the agent-facing expiry check is only a caller flag or an `EXPIRED` lot id (see N-9). | source-verified |

## Trace

- Public reads: `get_observation`, `get_fields`, `get_inventory`, `get_field_status`, `get_nutrient_status`, `get_nitrogen_balance`, `get_fertilizer_applications`.
- Producers: `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`), `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`), nutrient views in `observe-views.ts`.
- Persisted source: soil pool, stand uptake, inventory, work orders; no caller-supplied value is echoed as truth.
- Observation basis: projected numbers carry `ObservationBasis`; advisory slices are excluded from settlement (`lat.md/tools.md#Observations`).

## Findings

- **N-7 (Low):** no alert covers N sufficiency/deficiency; the generic nutrient alert keys off erosion or P/K levels (`src/farmbench/engine/observe-alerts.ts:1183-1192`). The reads exist, so this is friction rather than hidden state.
- **N-9 (Low):** the expiry state an agent could be warned about is not engine-backed; see stage 7.

## Stage verdict

**Partial.** Inventory, soil N, uptake, history and dedicated nutrient tools are disclosed with actionable hints, but the N-sufficiency alert is missing.

