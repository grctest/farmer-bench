# Stage 2 - Schedule

## What works (source-verified)

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS`
  is a catalog of named campaigns (`derecho_recovery`, `wet_spring_chain`, ...)
  with ordered steps carrying `kind`, `offsetDays`, `durationDays`, `severity`
  and a note.
- `compoundDisasterSchedule(campaignId, startDay)` expands steps to absolute
  start/end days (validating 1..365), sorted deterministically by start day then
  kind.
- `armDisasterCampaign` (events.ts) validates the campaign id and start day,
  refuses a duplicate/exact re-arm, checks cash, and posts a professional-fees
  retainer through the ledger. `startDisasterCampaign` is the run-config
  variant.

## Gaps for an agent

- **A past start day is accepted.** `armDisasterCampaign` validates only
  `1 <= startDay <= 365`; the event system fires a step only when
  `step.startDay === clock.day` (`events.ts` line ~881, `continue` otherwise). A
  campaign armed with an elapsed start charges the retainer and silently skips
  the elapsed steps (High; the prompt's caveat).
- The retainer price is a single constant with no relation to the campaign's
  length or severity (Low).

## Fix

Refuse `startDay < current day` with a `CAMPAIGN_START_IN_PAST` code (or clamp
to today and reprice), and expose the next unelapsed step in the result.
