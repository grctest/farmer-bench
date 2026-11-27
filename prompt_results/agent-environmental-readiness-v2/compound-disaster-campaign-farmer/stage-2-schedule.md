# Stage 2 — Schedule (compound-disaster-campaign farmer)

**Stage question:** is the wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded year?

Verdict: **Not for the persona's campaign.** A campaign mechanism exists and one driver arms a different campaign; the requested sequence is not defined at all.

## What works

- `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS:36-162`) defines four campaigns: `derecho_recovery` (derecho→power_outage→flood→price_spike), `wet_spring_chain` (flood→fuel_shortage→power_outage), `hail_replant_squeeze` (hail→wind→replant_squeeze→power_outage), `wind_derecho_chain` (wind→derecho→power_outage→replant_squeeze).
- `CompoundDisasterKind` includes `wind`, `hail`, `flood`, `replant_squeeze` and more (`:5-15`), so the building blocks exist.
- `compoundDisasterSchedule` (`:165-195`) resolves chronological windows from a start day with validated bounds and sorted steps; `activeCompoundDisasters` (`:198-209`) filters by day.
- `startDisasterCampaign` writes `runConfig.activeDisasterCampaign` (`events.ts:201-214`), and the `compound_disaster_year` lifecycle driver calls it with `('hail_replant_squeeze', 90)` (`lifecycle-drivers.ts:692-693`), with a published provisional NAV band (`lifecycle-drivers.ts:372-376`).

## What is broken / missing

1. **Persona campaign absent (Critical).** There is no `wind_hail_flood_replant` (or equivalent) campaign. No campaign contains all four of wind, hail, flood and replant_squeeze in that order; the closest are `hail_replant_squeeze` and `wind_derecho_chain`. The agent cannot watch *this* campaign.
2. **No default seeded schedule (High).** Campaign arming is confined to one lifecycle driver; default and scripted runs have `activeDisasterCampaign === undefined`. The `environmentalEventDriverState` transform is also only invoked by lifecycle drivers (`lifecycle-drivers.ts:809-829`), not by `farmbench run --driver scripted_farm_year --seed 1`.
3. **No tool path to schedule (Critical).** See Stage 1.

## How to fix

- Add a `wind_hail_flood_replant` campaign to `COMPOUND_DISASTER_CAMPAIGNS` with offset days encoding wind (0), hail (1), flood (2) and replant_squeeze (5) and reachable severities.
- Expose `arm_disaster_campaign` as a tool (Stage 1 fix) and optionally seed it in a dedicated fixed-seed scenario.
- Add a `mechanicScenarios` entry for the campaign in `docs/reference/scripted-year-baseline.json`.

Cross-refs: [[lat.md/weather#Climate regimes]], [[lat.md/events-markets#Events]], [[lat.md/runner-scripts#Emergency response playbooks]].
