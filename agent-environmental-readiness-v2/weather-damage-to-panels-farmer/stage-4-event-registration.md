# Stage 4 — Event registration

Question: do extremes register as damaging events?

## Design intent

`lat.md/events-markets.md#Events`: events are rolled, staged, revealed and scored; `createEventSystem` wires them into the tick; calibrated packs gate heavier scenarios.

## What works

- `src/farmbench/engine/events.ts#createEventSystem` (`:231-603`) is assembled in `src/farmbench/engine/systems.ts:162-164` whenever the catalog supplies events, and `events` precedes `scheduler` in `standardSystemNames` (`:139-153`). The event system runs every tick on the public path.
- Fire damage: `:401-413` picks one deterministic structure and subtracts 25 condition per fire; `:433-441` writes the condition; `:359-386` posts repair expense.
- Storm damage: `:531-539` loops `STORM_DAMAGE_EVENT_IDS = {storm, derecho, hail, blizzard, winter_storm, wind}` (`:72-76`) and calls `applyStructureWeatherDamage` with severity from `eventSeverityMagnitude` (`:88-97`). That helper (`infrastructure-assets.ts:341-399`) reduces condition and resale by up to `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`:33`) and stamps `cause`, `stormDamagePct`, `lastStormDamageDay`.
- Storm outage: `:504-530` calls `reportStormGridOutage` for `STORM_OUTAGE_EVENT_IDS`; `:474-503` auto-opens `power_outage`/`flood` incidents via `openIncident` with notices and alerts.
- Compound campaigns: `:315-346` maps `activeCompoundDisasters` steps to catalog event ids through `CAMPAIGN_STEP_EVENT_IDS` (`:217-228`) and applies `compoundEventFactor` (`:727-734`). So campaign steps are **functional when armed**.

## What is broken / missing

- `derecho`/`blizzard`/`storm`/`wind` have 0 probability in `events.json`; only `hail` (0.08) and `winter_storm` (0.12) actually reach the damage path in an ordinary run. The campaign armer `startDisasterCampaign` (`events.ts:201-214`) is called only by `src/farmbench/runner/lifecycle-drivers.ts:693` and the scenario library — there is no public tool, CLI flag or `RunConfigSelection` field for it. An agent cannot choose to face a derecho/blizzard.
- Damage notices use `uniqueNoticeId` and casualty codes (`EVENT_<ID>`), but `noticeEnablingTool` in `observe.ts` has no `EVENT_HAIL`/`EVENT_DERECHO` case, so notices do not name `repair_structure`.

## How to fix

- Expose `start_disaster_campaign(campaignId, startDay)` as a phase-gated tool (validating ids via `COMPOUND_DISASTER_CAMPAIGNS`), or add `activeDisasterCampaign` to `RunConfigSelection`/CLI args.
- Add enabling-tool mappings for storm event codes so notices point at `get_enterprise_status`/`repair_structure`.
