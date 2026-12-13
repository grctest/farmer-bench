# Stage 2 - Schedule

**Contract:** is the wind->hail->flood->replant-squeeze campaign actually scheduled and active on
the seeded year?

**Result:** the campaign is defined and can be scheduled, but it is not active on a standard seeded year, and arming accepts a start day in the past or one whose steps run past day 365. No runtime probe was run.

## Source chain

- Definitions: `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather-compound-disasters.ts:38-214`).
  `wind_hail_flood_replant` (`:132-163`) is wind day 0 (1 day, 0.65), hail day 1 (1 day, 0.8),
  flood days 2-3 (2 days, 0.7) and replant_squeeze days 4-6 (3 days, 0.75).
- Schedule resolution: `compoundDisasterSchedule` (`weather-compound-disasters.ts:215-245`) validates
  `1 <= startDay <= 365`, maps each step to `startDay + offsetDays` .. `+ durationDays - 1`,
  clamps severity to 0..1 and sorts by start day then kind. `activeCompoundDisasters`
  (`:248-259`) validates `day` and filters the schedule.
- Arming: `arm_disaster_campaign` (`src/farmbench/tools/registry/events.ts:243-345`) and
  `armDisasterCampaign` (`src/farmbench/engine/events.ts:689-737`) charge
  `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000` (`events.ts:687`) and persist
  `runConfig.activeDisasterCampaign`.
- Run-config path: `facade.ts:206-210` applies a `disasterCampaign` option at run creation;
  `run-config.ts:290-292` stores it.

## What works

- The campaign set is real and includes the prompted wind->hail->flood->replant sequence with four overlapping steps.
- The schedule is deterministic and sorted, and the retainer posts a real ledger entry.
- Only one campaign is intended to be active: the tool refuses a second arm while the existing schedule still runs (`events.ts:306-336`).

## What is broken or missing

1. **F-02 - not scheduled by default.** Nothing arms a campaign on a standard seeded year; the only non-test sources are an explicit run-config option and the paid tool.
2. **F-01 - a past start day is accepted.** The campaign path validates only `1 <= startDay <= 365` (`events.ts:697-699`; tool `events.ts:251-264`), unlike the single-event path which refuses `startDay <= state.clock.day` (`events.ts:266-273`). The retainer is charged immediately, but elapsed steps never fire because the Night pass requires `step.startDay === clock.day` (`events.ts:877-882`).
3. **F-05 - a late start can run past day 365.** `startDay + offsetDays + durationDays - 1` is not checked. `wind_hail_flood_replant` armed at day 360 schedules the replant step on days 364-366; day 366 does not exist, so those steps can never fire and the retainer buys nothing for them.
4. **The engine authority is weaker than the tool.** `armDisasterCampaign` refuses only the identical campaign/day (`events.ts:700-703`); the "single active campaign" rule lives in the tool, so a direct engine caller can overwrite a running campaign.

## Fix

- Require `startDay >= state.clock.day` (or `>`) in the campaign path and report the first skipped step kind/day.
- Reject `startDay + max(offsetDays + durationDays - 1) > 365`, or clamp and report the truncation in the arming response.
- Move the single-active-campaign check into `armDisasterCampaign` so every caller shares it.
- Arm the persona's campaign by default through the run configuration.

## Regression scenarios

- **Positive:** on day 50, arming `wind_hail_flood_replant` at day 10 is refused with `VALIDATION_ERROR` and cash is unchanged; arming at day 360 is refused with the last step day in the error data.
- **Negative:** arming a future in-horizon campaign still posts the retainer once and sets `runConfig.activeDisasterCampaign`.
