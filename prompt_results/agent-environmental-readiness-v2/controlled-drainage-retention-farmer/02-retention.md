# Stage 2 - Retention

Stage question: does `controlledDrainageRetention` grow with days blocked and bound the retained share from state?

## What works

- The curve is explicit and bounded: 0 for a free outlet, otherwise `min(0.6, 0.35 + min(age, 30)/100)` with `age = max(0, currentDay - outletSetDay)` (`src/farmbench/engine/water-operations.ts:764-777`).
- It reads only persisted state (`outletControl`, `outletSetDay`) and the run clock - no caller label can set the fraction.
- The quarter-day flux passes the real clock day, so the retained share does grow from 0.35 to 0.6 over 30 days on the path that actually moves soil water (`src/farmbench/engine/agronomy-field-weather.ts:308-312`).
- The field readout publishes the same day-grown fraction for the agent (`src/farmbench/engine/observe-views.ts:641-651`).

## What is broken or missing for an AI agent

- **A blocked outlet never retains a growing share** (DR-1). `controlledDrainageRetention` looks only at `outletControl === 'controlled'`; `outletBlocked` is a separate flag that multiplies the coefficient by exactly 0.25 forever (`src/farmbench/engine/tile-drainage.ts:192`). Nothing records a blocked day, so no age curve is possible even in principle (`src/farmbench/engine/water-operations.ts:738-761`).
- **The coefficient path reads a frozen retention** (DR-2). `outletControlFactor(field)` calls `controlledDrainageRetention(field, field.outletSetDay ?? 0)` with no current day, so age is always 0 and the value is always 0.35 (`src/farmbench/engine/tile-drainage.ts:8-18`, called from `185-203`). The same setting is therefore 0.35 for trafficability and 0.6 for the flux after 30 days.
- **Retention is applied more than once per tick.** In one agronomy tick it raises the tile threshold (`src/farmbench/engine/tile-drainage.ts:236-243`), lowers the drainage capacity through the control factor (`193`), and cuts gravity drainage in the soil flux (`src/farmbench/engine/soil.ts:538-548`). Each step is defensible on its own, but the retained-share magnitude the agent reads (0.35-0.6) is not the factor applied to any single term.

## Verdict

The controlled curve is real, bounded and state-derived, but the blocked outlet has no curve and the coefficient path ignores the growth.
