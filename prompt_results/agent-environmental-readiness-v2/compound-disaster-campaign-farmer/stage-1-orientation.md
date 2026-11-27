# Stage 1 — Orientation

**Question:** does the agent see the scheduled campaign and its stages?

## Source-verified reads

- `get_disaster_campaign` (`src/farmbench/tools/registry/events.ts:149-199`) returns, when `state.runConfig.activeDisasterCampaign` exists: `campaignId`, `startDay`, the sorted `schedule` (from `compoundDisasterSchedule`), `activeStages` (from `activeCompoundDisasters`), `activeHazardCount` and `compoundFactor`, with `enablingTool: 'respond_to_incident'`.
- With no campaign armed it returns `{ active: false, availableCampaigns: Object.keys(COMPOUND_DISASTER_CAMPAIGNS) }` (`events.ts:156-166`).
- `get_events` / `get_events_summary` expose staged events with magnitude and affected systems (`events.ts:42-91,257-272`); `get_incident_status` exposes open playbooks and remaining actions (`registry/emergency-response.ts:84-102`).
- The observation publishes `externalities.campaignId`, `compoundFactor`, `activeHazardCount` and `incidents[]` (`src/farmbench/engine/observe-views.ts:1367-1416`, `observe.ts:2018-2040`).

## Gap

- Orientation is only available **after** a campaign is armed. A default seeded run has `activeDisasterCampaign === undefined`, so the morning read says `active: false` and lists the four available ids.

**Verdict:** works, conditional on arming. **Runtime-probed: none.**
