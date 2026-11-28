# Stage 3 — Trigger

**Verdict: LIVE logic, unreachable and brittle.**

## Design intent

`lat.md/events-markets#Markets and risks#Events` expects a multi-day band to arm and fire across consecutive days.

## Traced caller chain

`hotDayStreak(...) === HEAT_DOME_REQUIRED_HOT_DAYS` (`events.ts:334-339`).

## What works (evidence)

- [source-verified] `hotDayStreak` counts consecutive ≥trigger days and an event is created when armed (`events.ts:175-193,361-383`).

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] Worst streak = 2 < 5 on seed 1.
- [source-verified] Strict `=== 5` misses a 6-day dome; `applyClimateRegimeState` never injects multi-day dome temperatures (`weather.ts:1104-1185,1522-1576`).

## How to fix

- Change `===` to `>=` and couple the event window to regime state via a bounded severity-scaled tMax uplift on one weather authority.
