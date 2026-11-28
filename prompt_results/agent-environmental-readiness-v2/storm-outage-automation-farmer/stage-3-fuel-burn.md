# Stage 3 — Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

## Design intent

`lat.md/land-water.md` describes generator fuel as the continuity resource during an outage.

## What works (source-verified)

- `power-system.ts#generatorBurnForNight` / `#generatorNightFuelLitres` (`:203-225`) derive litres from installed kW with a one-litre floor.
- `advancePowerNight` (`:232-281`) burns fuel only while carrying load, posts a balanced `utilities`/`cash` ledger entry, reduces `generatorFuelL`, and restores `gridUp` at zero remaining days.
- `powerAvailable` (`:155-163`) keeps power on when the generator can carry installed automation load.

## What is broken / missing for an AI agent

- When `generatorUsable` is false, `litres = 0` is computed (`:241-245`) with no distinct `OUTAGE_FUEL_EXHAUSTED` notice, so an agent may not learn that continuity has failed until NAV moves.

## How to fix

Emit a `fuel exhausted` notice with `refuel_generator` enabling tool on the first night the generator cannot carry load.
