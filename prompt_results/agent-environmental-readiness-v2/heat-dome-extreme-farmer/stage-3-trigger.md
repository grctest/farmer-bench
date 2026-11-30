# Stage 3 — Trigger

## What the agent needs

When the multi-day trigger band is met, an event must arm and fire across consecutive days.

## What works

- `hotDayStreak` (`events.ts:362-380`) counts consecutive days above `HEAT_DOME_TRIGGER_TEMP_C = 35`; `HEAT_DOME_REQUIRED_HOT_DAYS = 5` and `HEAT_DOME_MIN_DURATION_TICKS = 20` are named constants (`events.ts:354-359`). [source-verified]
- NEW: `arm_disaster_campaign` with an `eventId` (`tools/registry/events.ts:228-262`) publicly stages any catalog event on a future day, including otherwise unreachable hazards — the stale "no arming tool" gap is resolved. [source-verified]

## What is broken or missing

- **D-01 (Critical):** [runtime-probed] seeds 1/2/3 max tMax 32.8/33.2/33.6 °C, 0 days ≥35 °C, worst ≥35 streak 2 — the trigger never fires from weather. [source-verified]
- **D-05 (Medium, partial):** `events.ts:525` still uses strict `=== HEAT_DOME_REQUIRED_HOT_DAYS`, so a 6-day dome is missed; the arming-tool portion is RESOLVED. [source-verified]
- **D-02 (Critical):** `applyClimateRegime`/`applyClimateRegimeState` (`weather.ts:1118-1191,1522-1590`) apply multipliers and a single-day `heatSpike` (+5–9 °C), never a multi-day dome band; `hotDayStreak` reads `weatherForRunDay` separately. Weather generation and event arming are uncoupled. [source-verified]

## How to fix

Change `===` to `>=`; couple the event window to a bounded, severity-scaled multi-day tMax uplift on one shared weather authority; assert an event fires on the audit seed.

## Renewal (current source)

Stage is partly functional: `events.ts:552` now uses `>= HEAT_DOME_REQUIRED_HOT_DAYS` with the constant set to 1 (`events.ts:383`), so D-05 is resolved, but the 35 °C trigger is still unreachable on the audit seeds (F1) and no multi-day tMax uplift couples weather to the armed window (F2).
