# Stage 3 — Trigger

**Wired and functional in code; physically rare.** The dome is armed when a real 5-day ≥35 °C streak is detected and creates a ≥6-day event, but the weather generator rarely produces such a streak without a hot/drought regime.

## Design intent

`lat.md/events-markets.md#Events` expects staged events; `lat.md/weather.md#Daily weather` and `#Climate regimes` define the temperature input. The persona asks whether the multi-day trigger band arms and fires across consecutive days.

## What works

- `HEAT_DOME_TRIGGER_TEMP_C = 35`, `HEAT_DOME_REQUIRED_HOT_DAYS = 5`, `HEAT_DOME_MIN_DURATION_TICKS = 20` (`events.ts#constants:154-159`), and `hotDayStreak` walks back from the current day through `weatherForRunDay` counting days with `tMaxC >= 35` (`:161-180`).
- `createEventSystem` fires only at Night, only when `heatDomeArmedForYear` and `hotDayStreak(...) === 5` (`events.ts:263-268`), and sets `expiresAtTick` to `max(20, definition.duration_ticks)` = 24 ticks = 6 days (`:298-305`). The catalog row's `duration_ticks: 24` is used.
- The campaign step mapper aliases `heat_wave → heat_dome` (`events.ts#CAMPAIGN_STEP_EVENT_IDS:216-228`), so a scripted heat step also realises the catalogued dome.
- Fired events carry a `compoundFactor` and notices (`events.ts:348-357`, `:452-460`), and `buildObservation` shows them as alerts.

## What is broken / missing for an AI agent

- July tMax normal is 30 °C and August 29 °C (`weather.ts:156-173`); `persistentTemperatureOffset` can add at most ~3.9 °C (`:1373-1395`) and daily noise ±1 °C (`:334`), giving a max ~35 °C without a spike. Heat spikes (+5–9 °C) occur on 5 % of summer days independently (`:1031-1046`), so five consecutive ≥35 °C days require five consecutive spikes unless a heat/drought climate regime adds +1.5..+2.5 °C (`applyClimateRegime:995-1017`; `catalog/data/climate/regimes.json`).
- Joint reachability on a fixed seed is therefore low: heat regime (0.08 catalogue probability) or drought (0.12) × armed (1/6). Whether seed 1 ever fires a dome is unverified because runtime probes are blocked; source analysis says it is unlikely.
- The trigger check uses `hotDayStreak(...) === 5` exactly; a day-6 streak will not re-arm, but the event already lasts 6 days, so this is benign.
- Event records are created at onset; observation exposes `hotDayStreak` and `armed`, but not a "watch/warning" stage before the 5th day (`events-breadth.ts#eventStage` helpers are not used by the event system).

## How to fix

Raise summer temperature variability or widen the trigger to a calibrated band (e.g. 4 of 5 days ≥35 °C) so a seed-level dome is representative, and apply the dome-frequency knob to arming. Add a seeded assertion that a pack-enabled hot-regime year produces exactly one `heat_dome` record with ≥20 ticks, and create watch/warning records before onset for agent lead time.

Citations: [[lat.md/events-markets#Events]], [[lat.md/weather#Daily weather]], [[lat.md/weather#Climate regimes]].
