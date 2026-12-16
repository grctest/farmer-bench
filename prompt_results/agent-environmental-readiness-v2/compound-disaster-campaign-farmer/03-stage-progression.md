# Stage 3 - Stage progression

## What works (source-verified)

- On each Night tick the event system materialises due campaign steps as events
  with a deterministic id (`EV-<year>-campaign-<campaign>-<kind>-<startDay>`),
  deduped against existing events, duration in ticks (`durationDays * 4`), a
  severity label, `affectedSystems`, `campaignId` and `rawSeverity`
  (`src/farmbench/engine/events.ts` lines 872-916).
- Active events are visible through the event readout, and the step sequence is
  ordered by the schedule.
- The heat-dome step carries `tMaxUpliftC` and an impact band.

## Gaps for an agent

- Steps fire only on their exact start day at Night; a sleep across the start day still catches it (Night runs each day), but a campaign armed mid-day on its start day after Night has passed skips that step forever (Low, related to stage 2).
- The step's severity label is a coarse band (`>=0.75 high`, `>=0.4 medium`, else low), so 0.7 and 0.74 are the same label (Medium, shared with stage 4).

## Verdict

**Functional**: stages fire in order and are visible.
