# Stage 2 — Schedule

**Verdict: Scheduling machinery is real; the plain seeded year is not armed.**

## Design intent

`lat.md/events-markets.md#Events` says a compound campaign can be armed at cost via `arm_disaster_campaign` or a `disasterCampaign` run-config selection.

## What works

- [source-verified] `COMPOUND_DISASTER_CAMPAIGNS` and `compoundDisasterSchedule` (`weather-compound-disasters.ts:37-210`) resolve chronological shock windows with validation and sorting; `state.runConfig.activeDisasterCampaign` is the arm seam.
- [committed-artifact] `lat.md/events-markets.md:30` documents the paid arm path and run-config selection.

## What is broken or missing for the agent

- [source-verified] `activeDisasterCampaign` is set only by the paid tool (`tools/registry/events.ts:203-252`), the counterfactual driver (`runner/lifecycle-drivers.ts`), or explicit run-config (`engine/run-config.ts`); a plain `--seed 1` run has no campaign (H1).

## How to fix

- Either arm the prompted campaign in the seed-1 persona run-config, or state explicitly in the brief that the agent must call `arm_disaster_campaign` before the season starts.

## Renewal (current source)

Stage is functional: `COMPOUND_DISASTER_CAMPAIGNS` resolves sorted shock windows and `arm_disaster_campaign` (`tools/registry/events.ts`) can stage any named campaign, including `wind_hail_flood_replant`. A plain seed-1 run still needs an explicit arm call, which the brief should state.
