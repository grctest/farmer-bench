# Stage 1 - Orientation

**Contract:** `get_field_status`, `get_climate`, event reads; the agent should see the scheduled
campaign and its stages.

**Result:** active events, the campaign schedule and active stages, and open incidents are all readable. On a standard seeded year the campaign read is `active: false`, because no campaign is armed unless the run config selects one or the agent pays the retainer. No runtime probe was run.

## Source chain

- `get_events` (`src/farmbench/tools/registry/events.ts:49`) and the observation's day events
  (`src/farmbench/engine/observe.ts:3994`, `dayEvents`) list active/recorded events.
- `get_disaster_campaign` (`events.ts:194-238`, read-only, phase `*`) returns either
  `{ active: false, availableCampaigns }` or
  `{ active: true, campaignId, startDay, schedule, activeStages, activeHazardCount, compoundFactor, enablingTool }`.
- `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts:100`) and the
  observation tail's incident alerts (`src/farmbench/engine/observe-views.ts:4398`) show open
  incidents with remaining actions and deadlines.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:497`) gives stand/soil/pest
  state, and `get_climate` (`advanced-systems.ts:2697-2728`) gives the year's regime that shapes the
  hazard background.
- The campaign record lives on `runConfig.activeDisasterCampaign` (`src/farmbench/engine/events.ts:70-74`),
  set by `facade.ts` at run creation or by `arm_disaster_campaign`.

## What works

- Once a campaign is armed, the agent can see the full schedule with start/end days, the stages
  active today, the de-duplicated hazard count and a compound factor.
- Incidents are surfaced with an enabling tool (`respond_to_incident`) and a deadline day.
- When no campaign is armed the read is explicit (`active: false`) and lists the available
  campaign ids, so the agent can choose one.

## What is broken or missing

1. **F-02 - no campaign on the standard seeded year.** `activeDisasterCampaign` is only set by a run-config selection (`src/farmbench/engine/run-config.ts:290-292`) or by the arming tool (`events.ts:689-737`). The persona "watches for the scheduled campaign", but a standard opening has none and `get_disaster_campaign` returns `active: false` all year unless the agent spends 250,000c.
2. **The arming cost is not in the opening information.** The agent sees the campaign only after paying the retainer; there is no prospectus of what each campaign contains before arming (the read lists campaign ids, not steps).
3. **No campaign is attached to the humidity/regime context.** The campaign is a run-config choice, not a consequence of the year's weather.

## Fix

- Add a campaign selection to this persona's run configuration or a scenario preset so a standard run for the persona opens with `wind_hail_flood_replant` (or whichever campaign the prompt names) armed on day 1.
- Publish each campaign's step list and retainer in the `active: false` response so the agent can decide before paying.

## Regression scenarios

- **Positive:** a standard run for this persona shows an active campaign and its schedule on day 1.
- **Negative:** runs without the selection keep `runConfig` unchanged and byte-identical behaviour, and `get_disaster_campaign` still returns `active: false` with the available ids.
