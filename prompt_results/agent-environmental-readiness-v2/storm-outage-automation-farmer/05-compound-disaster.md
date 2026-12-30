# Compound disaster

## Scope

`COMPOUND_DISASTER_CAMPAIGNS`, `INCIDENT_PLAYBOOKS`; do storm campaigns add real outage steps?

## What works

- `COMPOUND_DISASTER_CAMPAIGNS` in `src/farmbench/engine/weather-compound-disasters.ts` (re-exported
  by `weather.ts`) defines five campaigns, four of them with a `power_outage` step
  (`derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze`, `wind_derecho_chain`).
  `createEventSystem` materializes each step as an `EventState` tagged with `campaignId` and
  `rawSeverity`; `GRID_OUTAGE_EVENT_IDS` includes `power_outage`, so the event loop invokes
  `reportGridOutage` and `power_outage` is also auto-opened as an incident.
- Runtime probe (seed 1, `derecho_recovery` armed at day 1): after `advance_one_day`, power was
  `{gridUp: false, cause: "derecho", outageDaysRemaining: 3}`, the events list contained
  `derecho` and `power_outage` for the campaign, and notices included `STORM_GRID_OUTAGE`,
  `EVENT_POWER_OUTAGE`, `INCIDENT_POWER_OUTAGE` and `INCIDENT_POWER_OUTAGE_OPENED`. (`runtime-probed`)
- `INCIDENT_PLAYBOOKS` (`src/farmbench/engine/emergency-response.ts`) contains a `power_outage`
  playbook with `start_generator` and `check_cold_chain`; `respond_to_incident` charges real cash
  and records the action.

## What is broken or missing for an AI agent

- **The `power_outage` playbook is advisory-only (High F-03).** Runtime probe: after
  `open_incident {kind: "power_outage"}` and `respond_to_incident {action: "start_generator"}` the
  result carried `responseBasis: "ADVISORY_ONLY"` and the power state was byte-identical before and
  after (`gridUp: false`, `generatorFuelL: 198`, `generatorKw: 20`, `autoTransfer: true`).
  `applyPlaybookAssetEffect` has only `replant_squeeze` and `flood` branches, so beginning a
  generator never installs capacity, adds fuel, enables auto-transfer, or clears the outage.
- **`createRun({ disasterCampaign })` throws (Medium F-04).** `resolveRunConfig` writes
  `activeDisasterCampaign` into state and `facade.ts#createRun` then calls `armDisasterCampaign`
  again, which returns `CAMPAIGN_ALREADY_ARMED` and throws `RangeError`. The same campaign can only
  be armed via the paid 250,000c `arm_disaster_campaign` tool. (`runtime-probed` + `source-verified`)
- The `derecho_recovery` step order means the derecho's own `STORM_GRID_OUTAGE` cuts the grid first;
  the later `power_outage` step is refused with `ALREADY_OUT` and its own duration is not joined.
  For the shipped severities the derecho's 4-night outage covers the 3-day step, so this is benign
  here, but a campaign with a longer outage step than its storm event would silently shorten its
  declared outage. (`source-verified`, Low)

## Fix

- Add a `kind === 'power_outage'` branch to `applyPlaybookAssetEffect`
  (`src/farmbench/engine/emergency-response.ts`): for `start_generator`, require a healthy generator
  or set `autoTransfer: true` / add fuel and re-derive the availability bucket; if no usable source
  exists return an error naming `buy_automation`/`refuel_generator` rather than charging for a
  no-op. For `check_cold_chain`, stamp a cold-chain protection window on `herdWork`.
- In `facade.ts#createRun`, call `armDisasterCampaign` only when
  `state.runConfig?.activeDisasterCampaign === undefined` (or delete the duplicate arm now that
  `resolveRunConfig` applies it).
- In the campaign step handler, when a `power_outage` step lands on a grid already down, extend the
  outage to cover `max(remaining, step.endDay - startDay + 1)` instead of dropping it.
