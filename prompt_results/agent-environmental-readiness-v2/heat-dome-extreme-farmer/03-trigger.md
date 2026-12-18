# Stage 3 - Trigger

## What works (source-verified)

- `src/farmbench/engine/events.ts#createEventSystem` fires the dome only on a
  Night tick when the year is armed and
  `hotDayStreak(seed, climate, yearIndex, day) >= HEAT_DOME_REQUIRED_HOT_DAYS`
  (5) (lines 791-796). The strict `=== 5` gate recorded in the previous audit is
  gone.
- `hotDayStreak` walks backwards over `weatherForRunDay` and stops at the first
  day below `heatDomeHotDayThresholdC()` = `max(30, 32)` = 32, so it is a real
  consecutive-day test on seeded weather (lines 626-645).
- The generator now has a warm tail: a seeded summer heat spike of +5 to +9 C
  at 5% per day in crop-year months 6-8
  (`weather.ts#heatSpikeUpliftC`, lines 263-267 and 1374-1385), applied once by
  `applyClimateRegime` / `applyClimateRegimeState` (lines 1435-1437,
  1974-1976), plus the climate-regime temperature offset. This is the fix the
  previous audit asked for, so the old structural "never" is gone.
- An active dome stamps `tMaxUpliftC = (5 + 4 * severity) C` on the event
  (events.ts:851-862; armed path 382-393; campaign path 904-912), and
  `weather.ts#activeHeatDomeUpliftC` (2014-2027) applies the maximum uplift once
  to tMax (and 0.4 of it to tMin) in `resolveWeatherForDay` (2098-2121).
- Armed catalog events can be staged through `armCatalogEvent` /
  `arm_disaster_campaign`, so a dome is reachable even when the weather draw
  misses (events.ts:357-411; tools/registry/events.ts:266-303).

## Gaps for an agent

- **No already-active guard: one hot spell creates several overlapping domes.**
  The trigger loop appends a new `heat_dome` event on every Night tick the
  streak holds (events.ts:774-872, no `isEventActive`/id check), and each dome
  lasts `max(20, 24)` ticks. A 10-day streak produces ~6 concurrent dome
  records. Each is counted separately by `activeHazardCount`
  (events.ts:1397-1426), each is stamped with a rising `compoundFactor`
  (917-923), and each adds a notice (`NOTICE-${event.id}`). Temperature uplift
  is not doubled (`activeHeatDomeUpliftC` takes max), but compounding and the
  observation are inflated (new finding N1).
- **Whether the dome fires on a fixed seed is still unproven.** The warm tail
  exists, but the arm draw is 1-in-6 and the five-day streak is rare outside a
  heat regime. The prompt's post-remediation caveat still asserts it does not
  fire on the audit seeds; this audit could not re-probe that (no runtime
  allowed), so the seed-level claim stays open (H1 residual).
- **The July-only month gate is opt-in and off by default.**
  `liveHazardTriggersEnabledFor` returns true only when the run sets the flag
  (`src/farmbench/engine/run-config.ts`, lines 310-312), so a default run can
  trigger a "July" dome from a June or August streak (events.ts:818-824) (old
  L3, still present).
- **No watch/warning staging for the dome.** `stagedEventNotices` explicitly
  skips `heat_dome` (events.ts:310), unlike every other catalog event, so the
  first dome notice is the onset itself (N11).
- **`heatDomeTriggerBand()` has no production caller** (only tests) and its
  `minC: 30` is below the 32 C threshold actually used (N8).

## Verdict

**Functional mechanics, but it can multi-fire and the month gate is not
enforced by default.** No runtime probe was run.
