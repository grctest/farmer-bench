# Stage 2 — Retention

Question: does `controlledDrainageRetention` grow with days blocked and bound the retained share from state?

## What works

- **source-verified** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention(drainage, currentDay)` returns 0 unless `outletControl === 'controlled'`, and otherwise `min(0.6, 0.35 + min(age, 30) / 100)` where `age = currentDay − outletSetDay` (0 if unset). It grows from 0.35 to 0.6 over 30 days and is bounded.
- **source-verified** the inputs are persisted field state (outlet control and set day), not caller labels.
- **source-verified** `outletControlFactor(field, currentDay?)` maps retention to `1 − retention`, so a controlled outlet throttles drainage to 40–65% of the design coefficient.

## Gaps

- Retention does not depend on soil type, rainfall, or water table depth - only on days since the outlet was set. A heavy rain day retains the same share as a dry one.
- `outletSetDay` defaults to the current day when absent, so a controlled outlet with no recorded set day starts at the minimum retention.
- The blocked-outlet path (`outletBlocked === true`) bypasses this function and uses a fixed 0.25 multiplier.

## Fix

- Make retention a function of the water table / soil water relative to field capacity and the outlet set day, not only age.
