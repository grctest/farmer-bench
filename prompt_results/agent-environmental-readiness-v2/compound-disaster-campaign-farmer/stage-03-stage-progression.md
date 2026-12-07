# Stage 3 - Stage progression

Does each hazard fire in sequence, and are active campaigns visible?

## What works

- On each night the event system iterates `activeCompoundDisasters` and, when
  `step.startDay === clock.day`, pushes a real `EventState` with a unique
  per-year id, duration in ticks, severity band and `campaignId`
  (`src/farmbench/engine/events.ts:866-907`).
- Duplicate ids are skipped (`events.ts:876`), so replay does not double-post.
- `get_compound_disaster_status` recomputes `activeStages` from the clock
  (`src/farmbench/tools/registry/events.ts:205-220`), so the agent sees which
  stages are live.

## What is broken or missing

- The firing condition is an exact day equality. If a step's resolved day is
  beyond 365 it never matches, and if a campaign is armed after its first step
  day the earlier steps are silently skipped. There is no catch-up or
  "missed stage" report.
- Once armed, `activeDisasterCampaign` is never cleared. The campaign has no
  completion check, so it re-fires the same day offsets in **every subsequent
  year** (ids include `yearIndex`, so each year gets fresh events), and the
  status tool keeps reporting `active: true` forever.
- Campaign steps materialise only on the `night` phase, so a stage is visible a
  full phase after its nominal start day begins.

## Fix

- Track a campaign year/expiry on `activeDisasterCampaign` and clear it after
  the last step resolves.
- Fire any step whose day is `<= clock.day` and not yet fired, instead of exact
  equality, and record missed stages.

## Regression scenarios

- Positive: arming at day 360 with a day-4 offset leaves the later stage
  pending, not silently lost.
- Negative: after the campaign's final step the status tool reports inactive.
