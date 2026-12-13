# Compound disaster campaigns

Scripted multi-hazard campaigns: definition, schedule, arming and activation. Result: **broken lifecycle** (`E-01`, high).

Docs: [[weather#Climate regimes]], [[events-markets#Markets and risks#Events]], [[runner-scripts#Scripted runs and runners#Stress packs and scenario families]].

## Sources

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (37-197): five campaigns (derecho_recovery, wet_spring_chain, hail_replant_squeeze, wind_hail_flood_replant, wind_derecho_chain), each a list of `{kind, offsetDays, durationDays, severity}`.
- `#compoundDisasterSchedule` (215-245): validates only `startDay` 1..365, clamps severity to 0..1, projects `startDay + offsetDays` and `endDay = start + duration - 1`, sorts by start day then kind.
- `#activeCompoundDisasters` (248-259): filters the schedule by day-of-year.
- `src/farmbench/engine/events.ts#armDisasterCampaign` (689-737): validates the campaign id and start day, refuses an identical existing arm, requires 250 000 cents cash, posts a `professional_fees`/`cash` retainer and stores `runConfig.activeDisasterCampaign = {campaignId, startDay}` (678 and 733 for the opening non-charging path).
- `events.ts#createEventSystem` campaign block (875-916): on each Night tick, for every active step whose `startDay === clock.day`, appends an event with id `EV-<year>-campaign-<campaign>-<kind>-<startDay>` (deduped per year) and a duration of `durationDays × 4` ticks.
- Tool `src/farmbench/tools/registry/events.ts#arm_disaster_campaign` (243-364) and `#get_disaster_campaign` (194-238).

## `E-01` (high) Campaigns never expire, re-fire every year, and the "still running" guard ignores the year

- `activeDisasterCampaign` is written in exactly two places (`events.ts:678,733`) and never cleared (`grep activeDisasterCampaign` shows no delete/write elsewhere).
- The campaign block matches only day-of-year (877-882), and event ids include the current year, so every campaign step re-triggers in every subsequent year, forever. A one-time 250 000-cent "campaign" becomes a permanent annual extreme-event generator.
- The tool's single-campaign guard computes `stillRunning = state.clock.day <= lastStep.endDay` (registry/events.ts:313-323) with no year. On January 1 of the next year, `day`=1 is again <= any end day, so a finished campaign still reports `ALREADY_ACTIVE` and blocks a new arm until the day passes `endDay` again. `get_disaster_campaign` likewise reports `active: true` forever (201-236).
- A campaign starting near year end can project steps past day 365 (only `startDay` is validated, 225-227); those days are never active in `activeCompoundDisasters` (day must be 1..365, 253-258) but the events' `endDay` keeps the guard blocking even longer.

Exact fix: persist `startYearIndex` alongside `startDay`; compare absolute days (`absoluteRunDay(startYearIndex, startDay)`) in the tool guard, `get_disaster_campaign` and the event trigger; clear `activeDisasterCampaign` when the last step's absolute end passes (or mark it completed); and validate that every projected step lies within the arming year (or split steps across years explicitly).

Regression: positive - a campaign armed in year 0 does not trigger in year 1 and no longer blocks a year-1 arm after its last step; negative - steps fire exactly once in the arming year on their scheduled days and the retainer is charged once.

## Other observations (low)

- `armDisasterCampaign` charges the retainer even when overwriting a still-running campaign in a different request when called directly (the tool guards it, the engine does not); the facade opening path calls it at `facade.ts:206-216` and throws on failure, which is fine for an opening but means a preselected campaign must have the 250 000 cents available.
- `compoundDisasterSchedule` clamps an out-of-band severity instead of rejecting it, so a typo silently changes the crisis strength. Prefer a `RangeError` for authoring defects.
- `activeHazardCount` (events.ts:1404-1433) dedupes campaign steps: the event suffix `<campaignId>-<kind>-<startDay>` and the `activeSteps` key `campaign:<id>-<kind>-<startDay>` are the same spelling, so a step counted from both sources is not double-counted. Verified by inspection.
