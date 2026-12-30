# 3. Trigger

Scope: when the multi-day trigger band is met, does an event actually arm and
fire across consecutive days?

## What works

- **Trigger definition.** `HEAT_DOME_TRIGGER_TEMP_C = 32`,
  `HEAT_DOME_REQUIRED_HOT_DAYS = 5`, `HEAT_DOME_TRIGGER_BAND_C = {minC:30,maxC:34}`,
  published by `heatDomeTriggerBand()`. `hotDayStreak(seed, climate, yearIndex, day)`
  walks backwards logging consecutive days whose `tMaxC >= heatDomeHotDayThresholdC()`
  (32 °C).
- **The gate is live in `createEventSystem`.** A dome triggers on a `night` tick
  when `heatDomeArmedForYear(...) && hotDayStreak(...) >= HEAT_DOME_REQUIRED_HOT_DAYS`.
  `expiresAtTick = clock.ticks + max(20, 24)` = 6 days; the event carries
  `impactBandMidpoint: 0.075` and `tMaxUpliftC: 9` (5 + 4×1 for high severity).
- **Multi-day firing works on a firing seed.** Direct replay of
  `createEventSystem` for seed 151 produced a heat dome on day 136
  (2026-07-14) at the end of a 5-day ≥32 °C streak — i.e. the "multi-day trigger
  arms the event" path is real, not a notice-only stub (`runtime-probed`).
- **Public arming path works.** `arm_disaster_campaign` with
  `{ eventId: "heat_dome", startDay: 3 }` on seed 1 armed the event for day 3,
  returned `{severity:"high", durationTicks:24}`, and the event became `active`
  on day 3 with `tMaxUpliftC: 9` and `impactBandMidpoint: 0.075`
  (`runtime-probed`).

## What is broken or missing

1. **Responsive to the wrong thing — fires almost nowhere.** The trigger needs
   an already-armed year AND an independent 5-day ≥32 °C streak. Only 5 of 1,000
   seeds satisfy both (0.5 %), and `--seed 1` does not. The multi-day trigger band
   is only met by ~2.4 % of seeded years at all.
2. **Duplicate events for one physical dome.** While the streak stays ≥5,
   `createEventSystem` re-evaluates and pushes a *new* `heat_dome` event each
   night. Replaying seed 151 produced:

   | Day | streak | new dome events | compoundFactor |
   |---|---|---|---|
   | 136 | 5 | 1 | 1.00 |
   | 137 | 6 | 1 | 1.25 |
   | 138 | 7 | 1 | 1.50 |

   Three overlapping dome records and three `EVENT_HEAT_DOME` notices for one
   spell; `activeHazardCount` then reports 2–3 instead of 1. `activeHeatDomeUpliftC`
   takes the max so the tMax uplift is not tripled, but the hazard count and
   compound factor are inflated.
3. **The existing regression test is red.** `bun test
   tests/unit/engine/events-chains-e.test.ts -t "seeded hot night"` fails:
   the test picks seed 3 and its first ≥32 °C day (a single-day streak), and the
   new 5-day threshold correctly refuses to fire. The test was not updated with
   the threshold change. Separately,
   `tests/unit/engine/enh-heat-thresholds.test.ts` soybean test times out
   (>5 s) because it scans up to 100 seeds × 365 days of weather per lookup.
4. **`liveHazardTriggersEnabled` months are opt-in.** `HEAT_DOME_LIVE_MONTHS = [7]`
   is only enforced when the run config turns the flag on; by default a dome
   could fire outside July. (All five firing seeds land on July 14–26, so this
   is latent rather than exercised.)

## Evidence

- Runtime: seed-151 `createEventSystem` replay (days 130–146); 1,000-seed
  streak/arm sweep; dispatched `arm_disaster_campaign` + 3× `advance_one_day`;
  `bun test` on `events-chains-e.test.ts` and `enh-heat-thresholds.test.ts`.
- Source: `src/farmbench/engine/events.ts#hotDayStreak`,
  `#HEAT_DOME_REQUIRED_HOT_DAYS`, `#createEventSystem`, `#armCatalogEvent`,
  `#heatDomeTriggerBand`.
- Docs: `lat.md/events-markets.md`, `lat.md/weather.md`.

## Stage verdict

**Fail.** The trigger wires correctly when the band is met, but the band is met
by ~2.4 % of seeded years and then produces duplicate dome records and a red
regression test.
