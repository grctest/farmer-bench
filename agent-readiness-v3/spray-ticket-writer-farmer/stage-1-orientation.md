# Stage 1 - Orientation

**Question:** can the ticket writer see the inputs a complete spray ticket needs before issuing the order - field geometry, wind, buffers, and sensitive neighbours?

## Intended behavior

`lat.md/compliance-trade#Application label checks` says labels are enforced as data - rate, crop stage, buffer, pollinator, re-entry, and resistance rules - and spray tickets add contract terms through `extractSprayTicketFields`, `scoreSprayTicketInstruction`, `applySprayTicketDriftTerm`, and `priceSprayStopBreach`. `lat.md/weather#Field weather` says fields see local variation including drift exposure, and `lat.md/community-welfare#Community standing` says neighbour standing responds to complaints raised by sensitivity and distance. `lat.md/tools#Observations` promises a compact `buildObservation` view that projects fields, work orders, alerts, and notices. The intended orientation is a single consolidated ticket brief: field buffer, downwind sensitive neighbours, observed/forecast wind and rain, and the label's cutoffs.

## What works now

- `get_fields` and `get_field_status` expose field id, acres, trafficability, crop stage, and (in realism) zones (`src/farmbench/tools/registry/observe.ts#observeToolEntries`). Seed-1 probe: `F-001`, 40 acres, trafficable, no crop stand on day 1; `get_field_status` also returns blight pressure, prescriptions, and sensor fidelity.
- `get_community` exposes every neighbour with `kind`, `bearing`, `distanceKm`, `sensitiveCrop`, `standing`, and `complaints` (`src/farmbench/engine/community.ts#nearestSensitiveNeighbour`). Seed-1 probe: apiary at 0.6 km west (sensitive), orchard at 1.2 km east (sensitive), creek at 0.4 km south (water body), town at 2.5 km south, all standing 50.
- `get_weather_forecast` returns up to seven days of point and p10/p50/p90 wind (`windMs`), direction, precipitation, and humidity (`src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`). Seed-1 probe: day 2 wind 3.2 m/s from 255 degrees, precip 5.9 mm. `get_document` can read label reference documents (`src/farmbench/catalog/documents.ts#getDocument`).
- Machine and operator availability are visible through `get_capacity`/`get_observation.readiness`; the opening farm owns `sprayer_pull_60ft` and `W-owner` (seed-1 probe).

## What is broken or missing now

1. **No consolidated ticket input view (F-08).** `src/farmbench/engine/observe.ts#buildObservation` (`:643`) exposes `fields`, `workOrders`, `notices`, `alerts`, `readiness`, and `deadlines`, but no ticket completeness, drift exposure, downwind-neighbour distance, buffer requirement, or stop state. The seed-1 probe listed every observation top-level key and found none. The `fields` entries carry soil/acres/trafficability only. An agent must join `get_field_status`, `get_community`, `get_weather_forecast`, and `get_document` itself, with no enabling hint naming the ticket tool.
2. **The label buffer is not surfaced where a ticket is written.** `SPRAY_TICKET_PRECISION_FIELDS` includes `bufferM` (`src/farmbench/engine/spray-ticket-terms.ts:34-40`), but neither `buildObservation` nor `get_field_status` publishes the product label's `bufferM` (`src/farmbench/engine/application-constraints.ts:523` for `herbicide-broadleaf`), so the agent cannot compare its intended buffer with the legal setback without reading the document catalog out of band.
3. **Orientation cannot include stop states.** No tool returns `weatherForSprayStop` (`src/farmbench/engine/spray-ticket-terms.ts:226-238`) or a breach preview; the agent cannot see that a planned cutoff would have been breached.
4. **Dead orientation helpers.** `src/farmbench/engine/community.ts#driftComplaintRisk` (`:215`) and `src/farmbench/engine/weather.ts#driftSetbackDistanceM` (`:834`) have no live callers anywhere in `src/` or `tests/` (code-read), so the documented "risk by neighbour sensitivity and distance" readout is not available to an agent.

## Exact fixes

- In `src/farmbench/engine/observe.ts#buildObservation`, add a `sprayTicketInputs` view per field: label buffer (`CROP_PROTECTION_LABELS`), `nearestSensitiveNeighbour(state)`, `distanceToSensitiveM`, current `weatherForSprayStop`, and an `enablingTool: 'spray_field'` hint; source the values through `sprayTicketCompleteness` and `weatherForSprayStop` from `src/farmbench/engine/spray-ticket-terms.ts` rather than duplicating geometry.
- Extend `src/farmbench/tools/registry/observe.ts#observeToolEntries` with a read-only `get_spray_ticket_brief(field_id, product_id)` that returns the five precision fields with expected types plus label cutoffs - the same shape the `spray_field` schema will accept after F-01.
- Wire `driftComplaintRisk` and `driftSetbackDistanceM` into that brief so the documented helpers stop being dead code.
