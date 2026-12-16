# Stage 1 - Orientation

## What works (source-verified)

- The events tool group (`src/farmbench/tools/registry/events.ts#eventsToolEntries`)
  reads the campaign schedule and active steps
  (`compoundDisasterSchedule`, `activeCompoundDisasters`) and lists active
  events with their effects; `get_extreme_outlook` adds calibrated triggers.
- `get_field_status` and `get_climate` provide the farm baseline, and the
  incident tools expose open incidents.
- An armed campaign is persisted on `runConfig.activeDisasterCampaign`
  (`{campaignId, startDay}`).

## Gaps for an agent

- Nothing is armed by default: the agent must arm (or a run config must
  select) a campaign to see the persona's scenario at all (Medium - the
  prompt's caveat).
- The readout lists steps but does not say whether the campaign is "on track" versus "elapsed and skipped" (see stage 2) (Medium).

## Verdict

**Exposed and functional** for the schedule read.
