# Stage 1 — Orientation

**Question:** can the persona see crop stage, scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory, qualified operators and the next enabling tool *before* booking a spray, and does the public surface let it arrive at a ticket without hidden state?

**Outcome: Fully functional (source-verified).** Every needed input is published by a read-only, phase `'*'` or M/A/E tool. No mutation is required to ground a ticket.

## Trace

| Step | Public tool / action | Schema + alias admission | Handler | State read | Element |
|---|---|---|---|---|---|
| Field + crop stage + trafficability | `get_field_status` (`domain: observe`, `phase: '*'`) | `observability.ts#getFieldStatus` (L504), `schemaWithExtraArgs`; accepts `fieldId`/`field_id` | invokes `describeManagementZoneSeam` / `weatherForRead` | `state.fields[].cropStand`, `trafficable`, `zones[]`, `scoutingHistory`, `distanceToWaterM` | `observability.ts:504-…` |
| Work window + stop check + resistance | `get_spray_stop_status` (`observe`, `phase: '*'`) | order 1.96, `observability.ts:2976`; `fieldId`/`field_id`, `completionDay`/`completion_day`, optional `stopRule`/`stop_rule` | `assessWorkWindow`, `sprayStopBreach`, `weatherForSprayStop`, `projectResistanceTrajectory` | `state.clock.day`, `context.seed`, field weather | `observability.ts:2976-3053` |
| Drift risk + buffer mitigation | `get_drift_risk` (`community`, `phase: '*'`) | `community.ts:1950`; `fieldId`, `cropId`/`crop`, `bufferM`, advisory `windMs`/`windDirectionDeg` | `driftComplaintRisk`, `sprayDriftDecision` (0.25 tolerance), `waterSetbackGate` | neighbours, crop stands, `state.clock.day`, seed | `community.ts:1950-2010` |
| Observation alerts | `get_observation` | `observe.ts:328`, phase `'*'` | `buildObservation` (`observe.ts:5509`) | `sprayStop` view (`observe-views.ts:5786`), alerts with `enablingTool` | `observe.ts:639` names `get_spray_stop_status` |
| Scouting | `scout_field` (`field_work`, M/A/E) | `field-work.ts:708` | `scoutField` | writes `field.scoutingHistory` | — |
| Inventory | `get_inventory` | `observe.ts#observeToolEntries` | inventory read | `state.inventory` (product lots, L units) | — |
| Qualified operators | `manage_workforce` (`action=status` / `roster` / `hire`), `get_action_capacity` | `workforce.ts:37`, `scheduler.ts` | `workforceToolEntries`, `capacityResourcesForState` | `labour.workers[].certifications`, `workerSeams.specialty`, `skill`, `shiftHours` | `workforce.ts:37-…` |
| Field microclimate / buffers | `get_field_microclimate` | `observability.ts:2531` | `fieldWeatherProfileForField` | resolved `field.microclimate` + `locationM` | — |

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| `get_spray_stop_status` is registered once, phase `'*'`, read-only | source-verified | `tools/registry/observability.ts:2976-2985`, `observabilityToolEntries` L3086 |
| Stop status compares today's/selected day's **field** weather | source-verified | `weatherForSprayStop` → `fieldWeather(dailyWeather(...))`, `spray-ticket-terms.ts:245-257` |
| Stop status returns a breach only when the dispatcher supplies `context.seed` | source-verified | `observability.ts:3011-3025`; dispatcher sets `seed: session.run.seed` (`dispatcher.ts:665,1583`) |
| Drift risk at booking is visible before `spray_field` | source-verified | `community.ts:1981-1999`; `spray_field` calls `sprayDriftDecision` at `field-work.ts:370` |
| Observation publishes `sprayStop.workWindowStatus`, `driftBand`, `driftDecision` | source-verified | `observe-views.ts:5786-5860`, type `observe.ts:2037-2056` |
| Crop stage and trafficability read from persisted field truth | source-verified | `observability.ts:621` (`trafficable`), `field.cropStand.stage` |
| No hidden state required to write a ticket | source-verified | `createSprayWorkOrder` derives field, product, acres, legal context from state at `registry-work-orders.ts:2001-2175` |

## Notes / limits

- `get_drift_risk` publishes `sprayDriftDecision` with tolerance **0.25** while `spray_field` and `get_observation` use **0.35** (ST-06). The persona sees an inconsistent proceed/hold signal for risk in (0.25, 0.35].
- `get_spray_stop_status` never reads an existing order's `stopRule` (ST-08); the agent must re-supply the cutoff it booked.
- `get_field_status` paginates fields and zones; field ids, not hidden indices, are the addressing key. No phase lock blocks any of these reads.
- No runtime probe was executed; the "next enabling tool" claims rely on the tool response's `enablingTool` fields, which are source-verified literal strings and registered names (`validateRegisteredToolReference` runs on observation alerts).
