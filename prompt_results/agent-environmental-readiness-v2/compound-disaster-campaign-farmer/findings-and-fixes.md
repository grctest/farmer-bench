# Findings and fixes — compound-disaster campaign

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — Prompted sequence does not ship and no seeded year arms a campaign

**Evidence:** `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts:37-163`) contains `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze`, `wind_derecho_chain`; none is `wind→hail→flood→replant_squeeze`. `state.runConfig.activeDisasterCampaign` is only set by the paid `arm_disaster_campaign` tool (`registry/events.ts:203-252`) or the `compound_disaster_year` counterfactual driver (`runner/lifecycle-drivers.ts:707-708`).
**Fix:** add a `wind_hail_flood_replant` campaign whose steps are wind (d0), hail (d1), flood (d2), replant_squeeze (d4); if the persona is expected on seed 1, arm it in the seeded run-config path (or document that the agent must call `arm_disaster_campaign`).

## H2 — `replant_field` playbook action is a paid no-op

**Evidence:** `INCIDENT_PLAYBOOKS.replant_squeeze.actions` includes `replant_field` at 3,200c (`emergency-response.ts:126-143`), but `respondToIncident` (`:317-409`) only posts a ledger entry and calls `applyPlaybookAssetEffect`, which handles flood/outage only (`:170-206`). No work order, stand or inventory mutation.
**Fix:** in `applyPlaybookAssetEffect`, add branches that (a) convert `replant_squeeze` action `order_seed` into a charged seed lot / input delivery, and (b) convert `replant_field` into a `create_work_order('plant_field')` or a direct stand reset with a yield-penalty stamp; reuse `src/farmbench/engine/crop-completion.ts` authorities rather than inventing a second yield path.

## M3 — Hail/wind/replant stages never auto-open playbook incidents

**Evidence:** `events.ts:552-581` only calls `openIncident` for `flood` and outage kinds; the event-to-incident handoff skips hail, wind and replant_squeeze, so their playbooks (and 1–3 day clocks) require a manual `open_incident` call.
**Fix:** extend the mapping at `events.ts:553-559` to `hail→hail`, `wind→wind`, `replant_squeeze→replant_squeeze`, with the existing per-day handoff notice id.

## M4 — Incident losses do not compound

**Evidence:** `compoundEventFactor` (`events.ts:813-819`) is stamped on events and used by `eventLossCents` (`events-breadth.ts:121-142`), but `advanceIncidentsNight` charges `profile.lossPerDayCents * (1 - containment * 0.75)` with no factor (`emergency-response.ts:429-432`).
**Fix:** read the campaign's `compoundFactor` from `get_disaster_campaign`/state and pass it into `advanceIncidentsNight`, multiplying `lossCents` by `min(2, factor)`.

## M5 — Stage severity collapses to a magnitude midpoint

**Evidence:** campaign steps carry severity 0.4–0.9 (`weather-compound-disasters.ts:24,47-160`), but `events.ts:395-400` buckets it to high/medium/low and `eventMagnitude` (`events-breadth.ts:56-67`) ignores the severity argument for banded events.
**Fix:** pass step severity into `eventMagnitude` as a within-band interpolant (e.g. use the raw severity to scale between `band.low` and `band.high`) and carry it on the `EventState` for observation.

## M6 — `activeHazardCount` can double-count campaign steps

**Evidence:** `registry/events.ts:177-182` adds `active.length` (schedule-derived stages) to the count of live `state.events`, while `createEventSystem` also creates a real event for each fired step (`events.ts:383-403`). This inflates the `compoundFactor` shown to the agent.
**Fix:** compute `activeHazardCount` from the union of live event ids (deduplicating by `campaignId`/event id) rather than summing two overlapping sources.

## L7 — Prompt-cited symbol location

**Evidence:** `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters` are defined in `src/farmbench/engine/weather-compound-disasters.ts`, not `weather.ts`; they are re-exported from `weather.ts:1649-1656`, so the prompt's path resolves but the implementation lives elsewhere.
**Fix:** cite the defining module in the prompt/doc set, or move the definitions to `weather.ts` if the barrel is meant to be authoritative.

## Non-findings (verified correct)

- All three campaign symbols exist (via re-export), `eventMagnitude` exists in `events-breadth.ts`, playbooks are consumable through three registered tools, and `buildObservation` publishes campaign/incident blocks before the season is lost.
- No live model provider was invoked; no runtime probe was performed.
