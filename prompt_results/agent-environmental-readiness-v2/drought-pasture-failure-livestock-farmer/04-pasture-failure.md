# Stage 4 — Pasture failure

`isPastureGrowingSeason`, `paddockGrowthKgHa` and the withering feed supply.

## What works

- `isPastureGrowingSeason` ([[src/farmbench/engine/grazing.ts#isPastureGrowingSeason]]) bounds growth to crop-year days 1–245 (Mar–Oct) and validates the day.
- `paddockGrowthKgHa` ([[src/farmbench/engine/grazing.ts#paddockGrowthKgHa]]) caps regrowth by the paddock ceiling, scales by rain and nitrogen, and multiplies by `droughtForageFactor` (0.1 under drought).
- Nightly `advancePaddocksNight` regrows in season, honors the drought flag, and keeps the rest clock, so a withering pasture is observable through falling `forageKgHa`.
- Standing forage is additionally withered by the forage system ([[src/farmbench/engine/forage.ts]]) using event-or-regime drought.

## What is broken or missing

- `DROUGHT_FORAGE_FACTOR` is 0.1, but its own comment and the design prose describe drought as "zero supply" ([[src/farmbench/engine/grazing.ts#DROUGHT_FORAGE_FACTOR]]). Pasture still regrows 10% during a drought, so the documented failure and the implemented failure differ.
- Growth is calendar-gated by `isPastureGrowingSeason` only; during a declared drought in the growing season the only brake is the 0.1 factor, and there is no explicit "pasture failed" state the agent or aid path can key on.

## How to fix

Align the constant and docs (either 0 or document 0.1), and expose a pasture-failure flag when the drought factor and standing forage fall below a threshold. See F-M4.
