# Stage 3 - Stage progression

**Contract:** does each hazard fire in sequence, and are active campaigns visible to the agent?

**Result:** yes for firing and visibility, with one blind spot: a step that has already elapsed is silently skipped, and the agent-facing read shows only currently active stages, not which steps fired or were missed. No runtime probe was run.

## Source chain

- Firing: `createEventSystem` (`src/farmbench/engine/events.ts:748-...`) reads
  `runConfig.activeDisasterCampaign` (`events.ts:875`), iterates
  `activeCompoundDisasters(campaignId, startDay, clock.day)` at Night (`events.ts:876-882`),
  skips any step whose `startDay !== clock.day` (`events.ts:882`), and builds an event with a
  deterministic id, the mapped catalog event id (`CAMPAIGN_STEP_EVENT_IDS`, `events.ts:742-753`),
  a duration in ticks, a severity band from the authored severity (`events.ts:887-904`) and the raw
  severity (`events.ts:904`).
- De-duplication: an event id already in `state.events` is skipped (`events.ts:884`).
- Visibility: `get_disaster_campaign` returns `activeStages` from `activeCompoundDisasters` for the
  current day (`src/farmbench/tools/registry/events.ts:213-238`); `get_events` lists the created
  events; the observation lists day events (`src/farmbench/engine/observe.ts:3994`).
- Handoff: campaign events auto-open incidents for flood/hail/wind/replant/power outage
  (`events.ts:1112-1145`).

## What works

- Steps fire in sequence on their scheduled night and create real events with ids bound to campaign, kind and start day.
- Overlapping steps (wind day 0 and hail day 1; flood day 2 and replant day 4) coexist and each opens its own incident kind.
- The active-stage read is computed from the same schedule function the event system uses, so the agent and the engine agree on what is active today.

## What is broken or missing

1. **Elapsed steps are silently skipped.** Because firing requires exact day equality, arming after a step's start day loses that step with no notice or refund (F-01; `events.ts:882`).
2. **No per-step fired/missed status.** `activeStages` is a today-only view; an agent cannot tell whether a step fired yesterday, is pending, or was missed. History would have to be reconstructed from event ids.
3. **Authored severity is banded for display but not priced.** `rawSeverity` is stored (`events.ts:904`) but the loss call passes only the band string (F-03; `events.ts:938-943`).
4. **Steps whose start day exceeds 365 can never fire** (F-05).

## Fix

- Persist a per-campaign step ledger (`{kind, startDay, status: fired|pending|missed, eventId}`) and publish it in `get_disaster_campaign`.
- Refuse arming past steps (F-01) and past the horizon (F-05) so "missed" cannot happen silently.
- Pass `rawSeverity` into the loss path (F-03).

## Regression scenarios

- **Positive:** after the hail step fires, the campaign read marks it fired with its event id; the next day it is no longer "active" but remains in the ledger.
- **Negative:** a campaign armed on day 1 with all steps in the future produces the same event ids and schedule as today.
