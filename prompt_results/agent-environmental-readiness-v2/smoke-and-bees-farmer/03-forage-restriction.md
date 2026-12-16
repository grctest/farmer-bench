# Stage 3 - Forage restriction

## What works (source-verified)

- `forageIndex` takes an optional `smokeIndex` and multiplies by `smokeForageFactor(smokeIndex)`, so smoke really reduces foraging alongside rain/wind/temperature.
- The colony tick resolves the smoke index from the cached work window or an active wildfire event (`bees.ts` lines 1135-1140) and passes it into `forageIndex` (line 1300).
- The same smoke index drives smoke taint in storage (stage 4), so one value reaches both flight and taint.

## Gaps for an agent

- The smoke factor's curve is engine-internal; the agent cannot see the expected forage reduction before the day (Low).
- Smoke is applied to the colony, but in-field pollination service (`canonicalPollinationFactor`) does not receive it (stage 4/5) (Medium).

## Verdict

**Functional**: smoke work-window flags reduce bee flight in the simulation.
