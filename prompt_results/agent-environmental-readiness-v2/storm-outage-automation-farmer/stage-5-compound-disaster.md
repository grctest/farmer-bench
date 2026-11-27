# Stage 5 — Compound disaster

Question: do storm campaigns add real outage steps?

## Design intent

`lat.md/weather.md#Climate regimes` says `COMPOUND_DISASTER_CAMPAIGNS` and `activeCompoundDisasters` schedule multi-hazard campaigns; `lat.md/events-markets.md#Events` mentions armed campaigns via `armDisasterCampaign`.

## What works (source-verified)

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:37-163`) defines `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze` and `wind_derecho_chain`; each includes a `power_outage` step with 2–3 day durations and severities 0.5–0.8 (`:52-57`, `:91-96`, `:125-129`, `:150-154`). `weather.ts:1649-1656` re-exports the symbol, so the prompt's cited location resolves via re-export.
- `src/farmbench/engine/events.ts#armDisasterCampaign` (`:223-268`) charges a `DISASTER_CAMPAIGN_ARMING_COST_CENTS` retainer to `professional_fees` and stores `runConfig.activeDisasterCampaign`. `facade.ts#createRun` also arms a campaign from run config (`:173-183`).
- At night, `createEventSystem` materializes each due step as an `EventState` using `CAMPAIGN_STEP_EVENT_IDS` (`events.ts:376-402`; map at `:277-287`), and storm-family triggered events do call `reportStormGridOutage` (`:582-608`).

## What is broken / missing for an AI agent

- **High:** `CAMPAIGN_STEP_EVENT_IDS.power_outage = 'power_outage'` (`events.ts:280`), but `STORM_OUTAGE_EVENT_IDS` is `storm|derecho|hail|blizzard|winter_storm` (`events.ts:65-71`; mirrored in `power-system.ts:284-290`). Therefore a campaign `power_outage` step **does not take the grid down**; it only auto-opens a `power_outage` incident (`events.ts:552-581`) whose playbook charges 12,000 cents/day (`emergency-response.ts:77-93`). The prose "storm campaigns add real outage steps" is only half true.
- There is no direct tool to arm a campaign mid-run: `armDisasterCampaign` is called from run config/facade, not from a registered operations tool (grep of `tools/registry` shows no `arm_disaster_campaign` entry), so an agent cannot choose this playbook through the public tool surface.

## How to fix

- Add `'power_outage'` to both storm-outage id sets (or map the campaign step to a `storm` event with severity) so the step calls `reportStormGridOutage`.
- Register `arm_disaster_campaign` as a bounded operations tool with the published retainer cost.
