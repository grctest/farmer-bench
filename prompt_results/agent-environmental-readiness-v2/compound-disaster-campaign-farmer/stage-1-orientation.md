# Stage 1 — Orientation

**Verdict: Tools and notices exist; the prompted campaign is not named in reads.**

## Design intent

`lat.md/events-markets.md#Events` expects staged hazard notices with enabling tools; `lat.md/weather.md#Climate regimes` lists campaign scheduling.

## What works

- [source-verified] `get_disaster_campaign` / `arm_disaster_campaign` are registered in `tools/registry/events.ts#eventsToolEntries` (`:177-198`, `:203-252`); `buildObservation` publishes campaign/incident blocks from state (`observe-views.ts`).
- [source-verified] `activeCompoundDisasters` and `compoundDisasterSchedule` are reachable (re-exported from `engine/weather.ts:1675-1680`), and `COMPOUND_DISASTER_CAMPAIGNS` defines four named campaigns (`weather-compound-disasters.ts:37-163`).

## What is broken or missing for the agent

- [source-verified] No campaign named `wind_hail_flood_replant` exists (H1); the four are `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze` and `wind_derecho_chain`. An agent looking for the prompted stages will not find that label.

## How to fix

- Add the `wind_hail_flood_replant` campaign with steps wind(d0) -> hail(d1) -> flood(d2) -> replant_squeeze(d4), or document that the agent must arm `hail_replant_squeeze`.

## Renewal (current source)

Stage is functionally complete: `COMPOUND_DISASTER_CAMPAIGNS.wind_hail_flood_replant` (`weather-compound-disasters.ts:132-166`) now defines the prompted four-stage sequence and `get_disaster_campaign` is public. Former H1 is resolved; only the citation location remains (F2).
