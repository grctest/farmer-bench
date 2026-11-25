# Stage 1 — Orientation (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/tool-catalog.md#Info, compliance, and systems` and `lat.md/compliance-trade.md#Documents and label constraints` require the agent to see the spray ticket, stop rules and drift terms before committing a job.

## Exposed / reachable / functional

- `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts#get_spray_stop_status:1327-1383`, read-only, phase `*`) returns `assessWorkWindow(...).spray` status/code/enablingTool plus a live `sprayStopBreach` result (`:1354-1364`) and a `formatSprayStopRule` string (`:1377`). It accepts `fieldId`/`field_id` and an optional `stopRule` with `windKphMax`/`rainRisk`.
- Drift exposure is readable via `get_drift_risk` (`tools/registry/community.ts:739-766`), which returns continuous `driftComplaintRisk` from real wind and neighbour geometry plus neighbour report data.
- Ticket fields are expressible: `input-schema-fallbacks.json tools.spray_field` includes `stopRule`, `stop_rule`, `bufferM`, `mapRef`, `rateCardId`, `readBack`, `driftOverride`, `sprayNowOverride` (the latter three from `COMMON_TOOL_ARG_KEYS`, `input-schema-fallbacks.ts:280-289,346-468`), and `stopRule` is typed (`TYPED_TOOL_ARGS:622-652`).
- `get_work_orders` can return persisted work orders including their `effectData.stopRule`, so a ticket that was created can in principle be read back.

## Broken / missing for an AI agent

- `buildObservation` (`engine/observe-views.ts#buildObservationContext:909-944`) has no weather, stop-rule or drift view; `allAlerts` carries only a leaf-wetness hint to call `get_spray_stop_status` (`observe-alerts.ts:864-865`). There is no proactive alert telling the agent a cutoff is armed or currently breached.
- The `get_spray_stop_status` tool **only evaluates the `stopRule` passed in the call** (`observability.ts:1341-1353`); it does not read the active spray ticket's `effectData.stopRule` from work orders. A caller that omits `stopRule` always gets `breached:false` (`:1354-1356`), so a naive agent sees a false all-clear.
- `driftDepositionFactor`/`driftSetbackDistanceM` are published via the public engine barrel but there is no dedicated deposition readout in the day observation; drift risk requires the `get_drift_risk` call.

## How to fix

Add a `sprayStop` view to `buildObservationContext` sourced from active spray work orders' `effectData.stopRule`, current `weatherForSprayStop`, `assessWorkWindow`, and `driftComplaintRisk`, with `breached`, `reasons`, `deposition` and `enablingTool:'get_spray_stop_status'`. Make `get_spray_stop_status` default its `stopRule` from the matching work order when omitted.
