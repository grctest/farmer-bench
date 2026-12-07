# Stage 2 - Schedule

Is the wind->hail->flood->replant-squeeze campaign actually scheduled and
active on the seeded year?

## What works

- The exact prompted chain **does ship** as `wind_hail_flood_replant`
  (`src/farmbench/engine/weather-compound-disasters.ts:132-165`: wind day 0,
  hail day 1, flood day 2, replant_squeeze day 4).
- `arm_disaster_campaign` validates the campaign id and start day, charges
  `DISASTER_CAMPAIGN_ARMING_COST_CENTS` (250,000c) through the ledger, and
  persists `activeDisasterCampaign` (`src/farmbench/engine/events.ts:680-728`,
  tool at `src/farmbench/tools/registry/events.ts:228-341`).
- `compoundDisasterSchedule` resolves offsets into sorted start/end days and
  clamps severity (`weather-compound-disasters.ts:215-245`).

## What is broken or missing

- The campaign is not active by default; a standard seeded run will not see
  it unless armed. The prompt's "actually scheduled and active on the seeded
  year" therefore fails out of the box.
- A step's resolved `startDay` can exceed 365 (`startDay + offsetDays`), and
  the schedule validator only checks the campaign start, not the resolved
  step days (`weather-compound-disasters.ts:225-239`). Steps past day 365 can
  never fire (see stage 3).
- Arming is a flat 250,000c regardless of campaign length or severity, so a
  4-step and a 6-step campaign cost the same.

## Fix

- Validate every resolved step end day in `compoundDisasterSchedule` and wrap
  or reject campaigns that overflow the year.
- Price the retainer from the campaign's step count/severity, or document the
  flat fee as deliberate.
