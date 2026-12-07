# Stage 3 — Trigger

When the multi-day trigger band is met, does an event actually arm and fire
across consecutive days?

## What works

- The dome is a seeded yearly arm: `heatDomeArmedForYear`
  (`src/farmbench/engine/events.ts:641`) draws
  `uniform(seed,'events',yearIndex,'heat-dome-arm',0) < 1/6`, gated by
  `extremeEnabled('heat_dome', pack)`.
- On a night tick, `createEventSystem` (`events.ts:783-788`) fires when the year
  is armed and `hotDayStreak(seed, climate, yearIndex, day) >=
  HEAT_DOME_REQUIRED_HOT_DAYS`. `hotDayStreak` (`events.ts:619`) walks backwards
  day by day while `tMaxC >= heatDomeHotDayThresholdC()` (32 °C).
- A fired event carries a minimum duration of `HEAT_DOME_MIN_DURATION_TICKS = 20`
  (5 days at 4 ticks/day), so once created it persists across consecutive days.
- Optional live enforcement (`liveHazardTriggersEnabledFor`) restricts the dome
  to July (`HEAT_DOME_LIVE_MONTHS = [7]`).

## What is broken or missing for an AI agent

- **The trigger is one day, not a multi-day band.** `HEAT_DOME_REQUIRED_HOT_DAYS`
  is `1` (`events.ts:531`). The declared extreme is "above 35 C for at least 5
  July days" (`CALIBRATED_EXTREMES`, `calibrated-weather.ts:351`), but the live
  gate accepts a single 32 °C day. Any warm summer night after one hot day will
  fire the dome if the year rolled the arm. This is the central mismatch
  between the persona ("multi-day heat dome") and the mechanics.
- **No de-duplication: the dome re-fires every qualifying night.** The heat-dome
  branch (`events.ts:783-806`) never checks whether a dome is already active.
  Each night with `hotDayStreak >= 1` appends a new event with a distinct id
  `EV-${year}-${day}-${phase}-heat_dome`. A five-day hot spell creates up to
  five overlapping dome events, each active for 20 ticks.
- **Duplicates inflate compounding.** `activeHazardCount` (`events.ts:1395`)
  counts each overlapping dome id separately, and `compoundEventFactor`
  (`events.ts:1442`) raises the loss factor for each extra hazard, so a single
  heat dome can multiply losses as if several disasters were concurrent.
- **Month restriction is opt-in and off by default.** Without
  `liveHazardTriggersEnabled`, the dome may fire in any month, including a
  single warm spring day.

## Fix

1. Set `HEAT_DOME_REQUIRED_HOT_DAYS` to a calibrated multi-day value (the
   declared trigger implies 5) and update `heatDomeTriggerBand()` accordingly;
   if the declared 35 °C is kept unreachable, document the live band as the
   authority.
2. Skip triggering when `state.events` already holds an active `heat_dome`
   (mirror the `alreadyActive` check used elsewhere), or re-use a single stable
   event id per year so duplicates cannot stack.
3. Make the July band the default for the dome, not opt-in, or fold it into the
   trigger band itself.
