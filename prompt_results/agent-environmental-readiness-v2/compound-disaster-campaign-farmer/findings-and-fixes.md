# Findings and fixes — compound-disaster campaign

Severity: **H** = blocks an advertised capability, **M** = agent can be misled or mechanics are inert, **L** = citation/polish. All 7 findings are `[source-verified]`; no runtime probe was performed. **No previously reported finding was resolved** — all seven still reproduce.

## H1 — The prompted wind→hail→flood→replant sequence does not ship

**Evidence** `[source-verified]`: `engine/weather-compound-disasters.ts:37-163` defines exactly four campaigns: `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze` (hail/wind/replant_squeeze/power_outage) and `wind_derecho_chain` (wind/derecho/outage/replant). None is wind→hail→flood→replant. `state.runConfig.activeDisasterCampaign` is set only by the paid `arm_disaster_campaign` tool (`tools/registry/events.ts:203-252`), the `compound_disaster_year` counterfactual driver (`runner/lifecycle-drivers.ts:707-708`) or an explicit run-config selection (`engine/run-config.ts:303`). A plain seed-1 run does not arm it.

**Fix:** add a `wind_hail_flood_replant` campaign with steps wind (d0), hail (d1), flood (d2), replant_squeeze (d4); either arm it in the seeded run-config path for this persona or document that the agent must call `arm_disaster_campaign`.

## H2 — `replant_field` (and `order_seed`) playbook actions are paid no-ops

**Evidence** `[source-verified]`: `INCIDENT_PLAYBOOKS.replant_squeeze.actions` includes `order_seed` (2,200c) and `replant_field` (3,200c) (`emergency-response.ts:126-143`), but `applyPlaybookAssetEffect` (`:171-206`) handles only `flood/move_machinery`, `flood/sandbag` and `power_outage/check_cold_chain`, returning state unchanged otherwise. `respondToIncident` (`:318-409`) charges the action and calls that helper at `:379`; no work order, stand or inventory mutation follows.

**Fix:** in `applyPlaybookAssetEffect`, convert `order_seed` into a charged seed-lot delivery and `replant_field` into a `create_work_order('plant_field')` or a stand reset with a yield-penalty stamp, reusing `engine/crop-completion.ts` authorities.

## M3 — Hail/wind/replant stages never auto-open playbook incidents

**Evidence** `[source-verified]`: `events.ts:552-581` maps a fired event to an incident kind only for `flood` and `power_outage` (`STORM_OUTAGE_EVENT_IDS`); hail, wind and replant_squeeze are skipped, so their playbooks and 1–3 day clocks require a manual `open_incident`.

**Fix:** extend the mapping at `events.ts:553-559` to `hail→hail`, `wind→wind`, `replant_squeeze→replant_squeeze`, preserving the per-day handoff notice id.

## M4 — Incident losses do not compound

**Evidence** `[source-verified]`: `compoundEventFactor` is stamped on events (`events.ts:813-819`) and consumed by `eventLossCents` (`events-breadth.ts`), but `advanceIncidentsNight` charges `profile.lossPerDayCents * (1 - containment * 0.75)` with no compound factor (`emergency-response.ts:430-432`).

**Fix:** read the campaign `compoundFactor` from `get_disaster_campaign`/state and multiply `lossCents` by `min(2, factor)` in `advanceIncidentsNight`.

## M5 — Stage severity collapses to a band midpoint

**Evidence** `[source-verified]`: campaign steps carry severity 0.4–0.9 (`weather-compound-disasters.ts:24,47-160`), but `events.ts:395-400` buckets it to high/medium/low and `eventMagnitude` (`events-breadth.ts:56-67`) returns `(band.low + band.high)/2` for banded events, ignoring the severity argument.

**Fix:** use the raw step severity to interpolate between `band.low` and `band.high` and carry it on the `EventState` for observation.

## M6 — `activeHazardCount` can double-count campaign steps

**Evidence** `[source-verified]`: `tools/registry/events.ts:177-182` adds live `state.events` count to `active.length` (schedule-derived stages), while `events.ts:383-403` also creates a real event for each fired step. The overlap factor shown to the agent is inflated.

**Fix:** compute the count from the union of live event ids, deduplicating by campaign id/event id.

## L7 — Prompt-cited symbol location

**Evidence** `[source-verified]`: `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters` are defined in `engine/weather-compound-disasters.ts` and re-exported from `weather.ts:1650-1656`, so the prompt path resolves but the implementation lives elsewhere.

**Fix:** cite the defining module in the prompt/doc set, or move definitions into `weather.ts` if the barrel is authoritative.

## Previously reported, now resolved

**None.** All seven prior findings still reproduce. The prior "verified correct" items hold: three playbook tools are registered, `buildObservation` publishes campaign/incident blocks before the season is lost, and all prompt-cited symbols resolve (via re-export).

## Verified correct (not findings)

- `weather-compound-disasters.ts:165-195` resolves chronological shock windows with validation and sorting; `events.ts:383-403` fires staged events and emits a `COMPOUND_EVENT_FACTOR` notice when hazards overlap.
- `emergency-response.ts:29-140` publishes real per-day loss profiles and deadlines for every incident kind.
- No live model provider was invoked; no runtime probe was claimed.
