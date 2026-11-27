# Stage 3 — Trigger

**Verdict: The trigger logic is implemented but unreachable on the shipped seeds.** A dome arms only when the year rolls true *and* the field-day streak of ≥35 °C is exactly 5; the weather never reaches 35 °C.

## Design intent

`lat.md/weather#Climate regimes` says heat dome stays 1-in-6 with a five-hot-day streak gate; `lat.md/events-markets#Events` says every event is reachable in normal play.

## Traced caller chain

`createEventSystem.run` (`events.ts:290-345`) → `heatDomeArmedForYear(seed, yearIndex, enabledExtremePack)` (`:184-194`) AND `hotDayStreak(seed, climate, yearIndex, day) === HEAT_DOME_REQUIRED_HOT_DAYS` (`:163-181,322-327`) → creates an `EventState` lasting at least `HEAT_DOME_MIN_DURATION_TICKS = 20` (`:159,357-364`).

## What works (source-verified)

- `hotDayStreak` walks backward through `weatherForRunDay`, stopping on the first day below `HEAT_DOME_TRIGGER_TEMP_C = 35` (`events.ts:155-181`).
- On trigger, the event is stamped with the active-hazard `compoundFactor` (`:411-415`) and gets a multi-day duration window (`:359-364`).
- `[runtime-probed]` `heatDomeArmedForYear('3',0,DEFAULT_ENABLED_EXTREME_PACK) === true` — the probability arm works in principle.

## What is broken / missing for an AI agent (source-verified / probed)

- `[runtime-probed]` Maximum tMax over 365 days is 32.8 °C (seed `"1"`), 33.2 (seed `"2"`), 33.6 (seed `"3"`); the best consecutive ≥35 °C streak is **0** on all three. The `=== 5` streak test can therefore never pass, so no heat-dome `EventState` is ever created in the example year.
- The trigger uses strict equality `=== HEAT_DOME_REQUIRED_HOT_DAYS` (`events.ts:326-327`), so a streak of 6 would also fail; a longer dome is missed entirely.
- `applyClimateRegime` (`weather.ts:1104-1185`) applies only regime multipliers and a summer `heatSpike` of 5–9 °C on a bernoulli draw; it does **not** inject a catalogued multi-day dome. The event system and weather generation are not coupled for this extreme.

## How to fix

Change the trigger to `>= HEAT_DOME_REQUIRED_HOT_DAYS` and add a scenario/arming tool that injects the dome's multi-day temperatures into `applyClimateRegimeState` (e.g. a bounded severity-scaled tMax uplift for the event window), using the same seeded weather authority. Add a band test asserting a dome event actually fires on a fixed seed.
