# Stage 1 - Orientation

Does the agent see the scheduled campaign and its stages?

## What works

- `get_compound_disaster_status` (events registry) returns `active`,
  `campaignId`, `startDay`, the full `schedule`, `activeStages`,
  `activeHazardCount`, `compoundFactor` and `enablingTool`
  (`src/farmbench/tools/registry/events.ts:185-225`).
- When no campaign is armed it returns `active: false` plus the list of
  `availableCampaigns`, so the agent can discover what it could arm.
- The observation tail exposes `activeHazardCount` and `compoundFactor`
  (`src/farmbench/engine/observe-views.ts:1612-1621`), and event smoke-style
  alerts are emitted for overlaps (`src/farmbench/engine/events.ts:1068-1076`).

## What is broken or missing

- Nothing in a standard run arms a campaign: `activeDisasterCampaign` is only
  set by `arm_disaster_campaign`, the scenario config, or a lifecycle driver
  (`events.ts:658-728`, `src/farmbench/runner/lifecycle-drivers.ts:844`). The
  agent sees `active: false` unless it spends 250,000c to arm one.
- The status tool reports `enablingTool: 'respond_to_incident'` even when no
  incident is open yet, so the immediate next action is really
  `open_incident`.

## Fix

- Have the status payload distinguish "no incident open -> open_incident" from
  "incident open -> respond_to_incident".
- Optionally ship a default-armed scenario so the campaign lens is exercised
  without a paid retainer.
