# Findings and fixes — compound-disaster campaign

Severity: **H** = blocks the advertised capability, **M** = mechanics inert or agent misled, **L** = citation/polish. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All stale findings were re-checked against current source; none were fixed.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | Prompted wind->hail->flood->replant sequence does not ship / is not armed | OPEN | 1,2,7 |
| M2 | Medium | `order_seed` and `replant_field` are paid no-ops | OPEN | 5,6 |
| M3 | Medium | Hail/wind/replant stages never auto-open playbook incidents | OPEN | 3,6 |
| M4 | Medium | Incident losses do not compound | OPEN | 4,7 |
| M5 | Medium | Stage severity collapses to a band midpoint | OPEN | 4,6 |
| M6 | Medium | `activeHazardCount` double-counts campaign steps | OPEN | 4 |
| L7 | Low | Prompt-cited symbols live in a different module (re-export) | OPEN | 1 |

## H1 — Prompted campaign absent (OPEN)

- **Evidence [source-verified]:** `weather-compound-disasters.ts:37-163` defines exactly `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze` (hail/wind/replant_squeeze/power_outage) and `wind_derecho_chain`; no wind->hail->flood->replant. `activeDisasterCampaign` is armed only via paid tool / run-config / counterfactual driver.
- **Fix:** add `wind_hail_flood_replant` (wind d0, hail d1, flood d2, replant_squeeze d4) and arm it for the persona, or document the required arm call.

## M2 — Replant actions are paid no-ops (OPEN)

- **Evidence [source-verified]:** `emergency-response.ts:126-143` prices `order_seed`/`replant_field`; `applyPlaybookAssetEffect:171-206` handles only flood machinery/sandbag and outage cold-chain.
- **Fix:** mutate seedlot inventory and create/plant a stand with a yield-penalty stamp.

## M3 — No auto incident for hail/wind/replant (OPEN)

- **Evidence [source-verified]:** `events.ts:752-766` maps only `flood` and `STORM_OUTAGE_EVENT_IDS`/`power_outage` (`:247-257`) to incidents; hail maps to `power_outage`, wind/replant skipped.
- **Fix:** extend the mapping with per-kind playbooks and handoff notices.

## M4 — Incident losses ignore compounding (OPEN)

- **Evidence [source-verified]:** `emergency-response.ts:468-470` charges `lossPerDayCents * (1 - containment * 0.75)` with no compound factor, unlike `eventLossCents` (`events-breadth.ts:111-139`).
- **Fix:** multiply by `min(2, compoundFactor)` from state.

## M5 — Severity collapsed (OPEN)

- **Evidence [source-verified]:** `events.ts` buckets severity into high/medium/low; `eventMagnitude` (`events-breadth.ts:56-67`) returns the band midpoint and ignores the raw 0.4–0.9 step severity.
- **Fix:** interpolate within the band using raw severity and carry it on `EventState`.

## M6 — Hazard double-count (OPEN)

- **Evidence [source-verified]:** `tools/registry/events.ts:179-184` adds live `state.events` count to schedule-derived `active.length`, while `events.ts:610+` also creates a real event per fired step.
- **Fix:** dedupe by campaign/event id before computing `compoundEventFactor`.

## L7 — Symbol location (OPEN)

- **Evidence [source-verified]:** `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters` are defined in `engine/weather-compound-disasters.ts` and re-exported from `weather.ts:1675-1680`; the prompt path resolves but the implementation lives elsewhere.
- **Fix:** cite the defining module, or move definitions into `weather.ts`.

## Now resolved

**None.** All seven prior findings still reproduce at the current line numbers above. Verified-correct set holds: stage scheduling/sorting, real events per step, compound stamps on event losses, and three reachable incident playbook tools.

## Fix order

1. H1 + M2 (campaign exists and replant is real), 2. M3 + M4, 3. M5 + M6 + L7.
