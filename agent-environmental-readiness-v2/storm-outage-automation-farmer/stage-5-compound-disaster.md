# Stage 5 — Compound disaster

Question: do storm campaigns add real outage steps, and does a storm playbook exist?

## Design intent

`lat.md/weather.md#Climate regimes`: `COMPOUND_DISASTER_CAMPAIGNS` and `compoundDisasterSchedule` schedule multi-hazard campaigns; `lat.md/events-markets.md` covers events; the prior audit called these tables inert.

## What works

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:36-162`) defines `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze`, `wind_derecho_chain` with explicit `power_outage` steps (`:51-56`, `:90-95`, `:124-129`, `:149-153`).
- `src/farmbench/engine/events.ts:315-346` consumes `activeCompoundDisasters(campaign.campaignId, campaign.startDay, clock.day)` and realises each due step as a catalog event through `CAMPAIGN_STEP_EVENT_IDS` (`:217-228`). `power_outage` steps therefore take the grid down via `:504-530`, and storms auto-open incidents via `:474-503`.
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.power_outage` (`:77-93`) publishes `start_generator`/`check_cold_chain` actions with costs and a 1-day deadline; `openIncident` is called from `events.ts:487`, and `respond_to_incident` posts real costs/containment (`emergency-response.ts:180-230`).
- `get_disaster_campaign` (`tools/registry/events.ts:145-190`) is a read-only tool exposing schedule, active stages and overlap factor; `get_extreme_outlook` (`:95-143`) exposes calibrated pack status.

## What is broken / missing

- **Campaign arming is harness-only.** `src/farmbench/engine/events.ts#startDisasterCampaign` (`:201-214`) is called only by `src/farmbench/runner/lifecycle-drivers.ts:693` and selected by `src/farmbench/runner/scenario-library.ts:168-175`. There is no public tool, `RunConfigSelection` field or CLI flag, so an agent cannot arm `derecho_recovery`/`wind_derecho_chain` — the only source of derecho/blizzard outage steps (catalog probability 0).
- `get_disaster_campaign` is read-only: it reports `availableCampaigns` but cannot start one.
- The playbook's `start_generator` action only posts cost/containment; it does not itself install or refuel a generator, so an agent must do that through separate tools.

## How to fix

- Add a `start_disaster_campaign` tool that validates ids against `COMPOUND_DISASTER_CAMPAIGNS` and writes `runConfig.activeDisasterCampaign` (with a start-day bound), or expose `activeDisasterCampaign` via `--scenario` in the CLI.
- Have `respond_to_incident` with `power_outage/start_generator` call `refuel_generator`/asset servicing where a generator exists, or name those tools in the action result.
