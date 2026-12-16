# Stage 3 - Trigger

## What works (source-verified)

- `src/farmbench/engine/events.ts#createEventSystem` fires the dome only on a
  Night tick when the year is armed and
  `hotDayStreak(seed, climate, yearIndex, day) >= HEAT_DOME_REQUIRED_HOT_DAYS`
  (5). The streak walks backwards over `weatherForRunDay` and stops at the first
  day below `heatDomeHotDayThresholdC()` (`max(band.minC, 32)`), so it is a real
  consecutive-day test on seeded weather.
- The prompt's note records the former strict `=== 5` bug as fixed to `>=`.
- Armed catalog events can also be staged through `armCatalogEvent` /
  `arm_disaster_campaign`, so a dome is reachable even when the weather draw
  misses.
- An active dome stamps `tMaxUpliftC = (5 + 4 * severity) C` on the event
  (events.ts lines 388/857/906), which `src/farmbench/engine/weather.ts`
  (line ~2022) applies to the day's maximum temperature.

## Gaps for an agent

- **The dome cannot fire from weather on the audit seeds** (prompt's High
  caveat): five consecutive July days at >= 32 C need persistent warm offsets,
  and the monthly normal tMax is 30 C. Without arming, the natural path never
  triggers.
- The July-only month gate is enforced only when `liveHazardTriggersEnabled`
  (opt-in), so in a default run a 5-day 32 C streak in June could arm a "July"
  dome; the declared trigger says July (Low).

## Fix

Add a seeded warm-tail component or a heat-wave scenario to the generator and
a band test that asserts a dome fires from weather on that scenario; enable the
July band by default or publish the opt-in state in the trigger readout.
